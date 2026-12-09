import mongoose, { PipelineStage } from "mongoose";
import { parse } from "csv-parse/sync";
import { StatusCode, DressStyle } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import productModel, { generateUniqueProductSlug } from "../models/product.model";
import productVariantModel from "../models/productVariant.model";
import reviewModel from "../models/review.model";
import categoryModel from "../models/category.model";
import brandModel from "../models/brand.model";
import colorModel from "../models/color.model";
import sizeModel from "../models/size.model";
import saleModel from "../models/sale.model";
import { CreateProductDto } from "../utils/dtos/product.dto";
import { MESSAGES } from "../utils/helper/constants/messages";
import {
    ProductQuery,
    calculateBestSaleDiscount,
    escapeRegex,
    parsePagination,
    validateObjectId,
} from "../utils/helper/helper.functions";
import logger from "../utils/helper/logger";

const ALLOWED_PRICE_OPS = new Set(["gte", "lte", "gt", "lt"]);
const ALLOWED_SORT_FIELDS = new Set(["createdAt", "price", "totalSold", "averageRatings", "productName"]);
const ALLOWED_DRESS_STYLES = new Set<string>(Object.values(DressStyle));
const MAX_BULK_IMPORT_ROWS = 500;

const isSafeHttpUrl = (value: string): boolean => {
    try {
        const parsed = new URL(value);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
        return false;
    }
};

const addProduct = async (productData: CreateProductDto) => {
    const [category, brand] = await Promise.all([
        categoryModel.findById(productData.categoryId),
        brandModel.findById(productData.brandId),
    ]);
    if (!category) throw new AppError(MESSAGES.REFERENCED_CATEGORY_NOT_FOUND, StatusCode.NOT_FOUND);
    if (!brand) throw new AppError(MESSAGES.REFERENCED_BRAND_NOT_FOUND, StatusCode.NOT_FOUND);

    return productModel.create(productData);
};

const getAllProduct = async (queryString: ProductQuery = {}, isAdmin = false) => {
    // Build $match strictly from allowlisted parameters (prevents NoSQL injection)
    const matchQuery: Record<string, unknown> = { isDeleted: false };

    if (!isAdmin) {
        matchQuery.isActive = true;
    } else if (queryString.isActive !== undefined && typeof queryString.isActive !== "object") {
        matchQuery.isActive = String(queryString.isActive) === "true";
    }

    if (typeof queryString.search === "string" && queryString.search.trim()) {
        matchQuery.productName = { $regex: escapeRegex(queryString.search.trim()), $options: "i" };
    }

    const rawCategoryId = (queryString.categoryId ?? queryString.category) as unknown;
    if (typeof rawCategoryId === "string" && mongoose.Types.ObjectId.isValid(rawCategoryId)) {
        matchQuery.categoryId = new mongoose.Types.ObjectId(rawCategoryId);
    }

    if (typeof queryString.brandId === "string" && mongoose.Types.ObjectId.isValid(queryString.brandId)) {
        matchQuery.brandId = new mongoose.Types.ObjectId(queryString.brandId);
    }

    if (typeof queryString.style === "string" && ALLOWED_DRESS_STYLES.has(queryString.style)) {
        matchQuery.style = queryString.style;
    }

    if (queryString.isNewArrival === "true") {
        matchQuery.isNewArrival = true;
    }

    // Allowlisted price range operators
    const priceMatch: Record<string, number> = {};
    for (const key of Object.keys(queryString)) {
        if (key.startsWith("price[")) {
            const op = key.match(/^price\[([a-z]+)\]$/)?.[1];
            const numVal = Number(queryString[key]);
            if (op && ALLOWED_PRICE_OPS.has(op) && Number.isFinite(numVal) && numVal >= 0) {
                priceMatch[`$${op}`] = numVal;
            }
        }
    }

    if (queryString.price && typeof queryString.price === "object" && !Array.isArray(queryString.price)) {
        const priceObj = queryString.price as Record<string, unknown>;
        for (const [rawOp, rawVal] of Object.entries(priceObj)) {
            const op = rawOp.replace(/^\$/, "");
            const numVal = Number(rawVal);
            if (ALLOWED_PRICE_OPS.has(op) && Number.isFinite(numVal) && numVal >= 0) {
                priceMatch[`$${op}`] = numVal;
            }
        }
    }

    const variantMatch: Record<string, unknown> = {};
    if (typeof queryString.colorId === "string" && mongoose.Types.ObjectId.isValid(queryString.colorId)) {
        variantMatch["variants.colorId"] = new mongoose.Types.ObjectId(queryString.colorId);
    }
    if (typeof queryString.sizeId === "string" && mongoose.Types.ObjectId.isValid(queryString.sizeId)) {
        variantMatch["variants.sizeId"] = new mongoose.Types.ObjectId(queryString.sizeId);
    }

    const variantLookupMatch: Record<string, unknown> = {
        $expr: { $eq: ["$productId", "$$productId"] },
        isDeleted: { $ne: true },
    };
    if (!isAdmin) {
        variantLookupMatch.isActive = true;
    }

    const pipeline: PipelineStage[] = [
        { $match: matchQuery },
        {
            $lookup: {
                from: "productvariants",
                let: { productId: "$_id" },
                pipeline: [{ $match: variantLookupMatch }],
                as: "variants",
            },
        },
        {
            $addFields: {
                price: {
                    $ifNull: [{ $min: "$variants.variantPrice" }, null],
                },
                totalStock: {
                    $sum: "$variants.stockQuantity",
                },
            },
        },
    ];

    if (Object.keys(variantMatch).length > 0) {
        pipeline.push({ $match: variantMatch });
    }

    pipeline.push({
        $project: {
            variants: 0,
        },
    });

    if (Object.keys(priceMatch).length > 0) {
        pipeline.push({ $match: { price: priceMatch } });
    }

    // Sorting (allowlisted)
    let sortObj: Record<string, 1 | -1> = { createdAt: -1 };
    if (typeof queryString.sort === "string" && queryString.sort.trim()) {
        const parsedSort: Record<string, 1 | -1> = {};
        for (const rawField of queryString.sort.split(",")) {
            const trimmed = rawField.trim();
            if (trimmed === "top-selling") {
                parsedSort.totalSold = -1;
            } else {
                const desc = trimmed.startsWith("-");
                const field = desc ? trimmed.slice(1) : trimmed;
                if (ALLOWED_SORT_FIELDS.has(field)) {
                    parsedSort[field] = desc ? -1 : 1;
                }
            }
        }
        if (Object.keys(parsedSort).length > 0) {
            sortObj = parsedSort;
        }
    }
    pipeline.push({ $sort: sortObj });

    // Clamped pagination
    const { page, limit, skip } = parsePagination(queryString.page, queryString.limit, 10, 100);

    pipeline.push({
        $facet: {
            metadata: [{ $count: "total" }],
            data: [{ $skip: skip }, { $limit: limit }],
        },
    });

    const results = await productModel.aggregate(pipeline);
    const totalDocuments: number = results[0]?.metadata?.[0]?.total || 0;
    let products: Record<string, unknown>[] = results[0]?.data || [];
    const totalPages = Math.ceil(totalDocuments / limit);

    const now = new Date();
    const activeSales = await saleModel.find({
        isActive: true,
        startDate: { $lte: now },
        endDate: { $gte: now },
    });

    if (activeSales.length > 0) {
        products = products.map((product) => {
            const basePrice = typeof product.price === "number" ? product.price : 0;
            if (basePrice <= 0) return product;

            const { finalPrice, discountAmount, discountPercentage } = calculateBestSaleDiscount(
                basePrice,
                { _id: product._id, categoryId: product.categoryId, brandId: product.brandId },
                activeSales
            );

            if (discountAmount > 0) {
                return {
                    ...product,
                    originalPrice: basePrice,
                    price: finalPrice,
                    discountPercentage,
                };
            }
            return product;
        });
    }

    return {
        totalItems: totalDocuments,
        totalPages,
        currentPage: page,
        limit,
        hasNext: page < totalPages,
        hasPrev: page > 1,
        products,
    };
};

const getProductById = async (_id: string, isAdmin = false) => {
    validateObjectId(_id, "product ID");

    const productQuery: Record<string, unknown> = { _id, isDeleted: false };
    if (!isAdmin) {
        productQuery.isActive = true;
    }

    const productById = await productModel.findOne(productQuery).populate("categoryId").lean();
    if (!productById) throw new AppError(MESSAGES.PRODUCT_NOT_FOUND, StatusCode.NOT_FOUND);

    const variantQuery: Record<string, unknown> = { productId: _id, isDeleted: { $ne: true } };
    if (!isAdmin) {
        variantQuery.isActive = true;
    }

    const now = new Date();
    const [variants, reviews, activeSales] = await Promise.all([
        productVariantModel.find(variantQuery).populate("colorId").populate("sizeId"),
        // Never leak userEmail or guestUuid on public product details
        reviewModel.find({ productId: _id }).populate("userId", "userName").select("-guestUuid").sort({ createdAt: -1 }),
        saleModel.find({
            isActive: true,
            startDate: { $lte: now },
            endDate: { $gte: now },
        }),
    ]);

    const basePrice = variants.length > 0 ? Math.min(...variants.map((v) => v.variantPrice)) : 0;
    const { finalPrice, discountAmount, discountPercentage } = calculateBestSaleDiscount(
        basePrice,
        productById,
        activeSales
    );

    const productPayload: Record<string, unknown> = {
        ...productById,
        variants,
        reviews,
        price: finalPrice,
    };

    if (discountAmount > 0) {
        productPayload.originalPrice = basePrice;
        productPayload.discountPercentage = discountPercentage;
    }

    return productPayload;
};

const buildStorefrontPipeline = (match: Record<string, unknown>, sort: Record<string, 1 | -1>, limit: number): PipelineStage[] => [
    { $match: match },
    {
        $lookup: {
            from: "productvariants",
            let: { productId: "$_id" },
            pipeline: [
                {
                    $match: {
                        $expr: { $eq: ["$productId", "$$productId"] },
                        isActive: true,
                        isDeleted: { $ne: true },
                    },
                },
            ],
            as: "variants",
        },
    },
    {
        $addFields: {
            totalStock: { $sum: "$variants.stockQuantity" },
            price: { $ifNull: [{ $min: "$variants.variantPrice" }, null] },
        },
    },
    { $match: { totalStock: { $gt: 0 } } },
    { $project: { variants: 0 } },
    { $sort: sort },
    { $limit: limit },
];

const getRelatedProducts = async (categoryId: string, currentProductId: string) => {
    validateObjectId(categoryId, "category ID");
    validateObjectId(currentProductId, "product ID");

    return productModel.aggregate(
        buildStorefrontPipeline(
            {
                categoryId: new mongoose.Types.ObjectId(categoryId),
                _id: { $ne: new mongoose.Types.ObjectId(currentProductId) },
                isActive: true,
                isDeleted: false,
            },
            { createdAt: -1 },
            4
        )
    );
};

const getNewArrivals = async () => {
    return productModel.aggregate(
        buildStorefrontPipeline(
            { isActive: true, isDeleted: false, isNewArrival: true },
            { createdAt: -1 },
            10
        )
    );
};

const getTopSelling = async () => {
    return productModel.aggregate(
        buildStorefrontPipeline({ isActive: true, isDeleted: false }, { totalSold: -1 }, 10)
    );
};

const updateProduct = async (_id: string, updateData: Partial<CreateProductDto>) => {
    validateObjectId(_id, "product ID");

    const safeUpdate: Record<string, unknown> = { ...updateData };
    delete safeUpdate.totalSold;
    delete safeUpdate.averageRatings;
    delete safeUpdate.ratingCount;
    delete safeUpdate.isDeleted;

    if (typeof safeUpdate.productName === "string" && safeUpdate.productName.trim()) {
        safeUpdate.slug = await generateUniqueProductSlug(productModel, safeUpdate.productName.trim(), _id);
    }

    const updatedProduct = await productModel.findByIdAndUpdate(_id, safeUpdate, {
        returnDocument: "after",
        runValidators: true,
    });
    if (!updatedProduct) throw new AppError(MESSAGES.PRODUCT_NOT_FOUND, StatusCode.NOT_FOUND);

    return updatedProduct;
};

const deleteProduct = async (_id: string) => {
    validateObjectId(_id, "product ID");

    const deletedProduct = await productModel.findByIdAndUpdate(
        _id,
        { isDeleted: true, isActive: false },
        { returnDocument: "after" }
    );
    if (!deletedProduct) throw new AppError(MESSAGES.PRODUCT_NOT_FOUND, StatusCode.NOT_FOUND);

    await productVariantModel.updateMany({ productId: _id }, { isDeleted: true, isActive: false });

    return deletedProduct;
};

const updateStatus = async (_id: string, isActive: boolean) => {
    validateObjectId(_id, "product ID");

    const updatedProduct = await productModel.findByIdAndUpdate(
        _id,
        { isActive },
        { returnDocument: "after", runValidators: true }
    );
    if (!updatedProduct) throw new AppError(MESSAGES.PRODUCT_NOT_FOUND, StatusCode.NOT_FOUND);

    return updatedProduct;
};

const generateSku = (productName: string, colorName: string, sizeName: string, index: number): string => {
    const prefix = productName
        .replace(/[^a-zA-Z0-9]/g, "")
        .substring(0, 6)
        .toUpperCase();
    const colorPart = colorName.substring(0, 3).toUpperCase();
    const sizePart = sizeName.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
    const ts = Date.now().toString(36).toUpperCase();
    return `${prefix}-${colorPart}-${sizePart}-${ts}-${index}`;
};

const bulkImport = async (
    csvBuffer: Buffer
): Promise<{
    total: number;
    succeeded: number;
    failed: number;
    errors: { row: number; productName: string; error: string }[];
    products: unknown[];
}> => {
    const records = parse(csvBuffer, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        relax_column_count: true,
    }) as Record<string, string>[];

    if (records.length > MAX_BULK_IMPORT_ROWS) {
        throw new AppError(
            `CSV exceeds maximum of ${MAX_BULK_IMPORT_ROWS} rows per upload.`,
            StatusCode.BAD_REQUEST
        );
    }

    const total = records.length;
    const errors: { row: number; productName: string; error: string }[] = [];
    const products: unknown[] = [];
    let rowIndex = 0;

    const [allCategories, allBrands, allColors, allSizes] = await Promise.all([
        categoryModel.find({}).lean(),
        brandModel.find({}).lean(),
        colorModel.find({}).lean(),
        sizeModel.find({}).sort({ displayOrder: 1 }).lean(),
    ]);

    const categoryMap = new Map<string, string>();
    for (const c of allCategories) {
        if (c.categoryName) categoryMap.set(c.categoryName.toLowerCase(), String(c._id));
    }

    const brandMap = new Map<string, string>();
    for (const b of allBrands) {
        if (b.brandName) brandMap.set(b.brandName.toLowerCase(), String(b._id));
    }

    const colorMap = new Map<string, string>();
    for (const c of allColors) {
        if (c.productColorName) colorMap.set(c.productColorName.toLowerCase(), String(c._id));
    }

    const sizeMap = new Map<string, string>();
    for (const s of allSizes) {
        if (s.sizeName) sizeMap.set(s.sizeName.toLowerCase(), String(s._id));
    }

    for (const record of records) {
        rowIndex++;
        try {
            const productName = record.productName?.trim();
            if (!productName) {
                errors.push({ row: rowIndex, productName: "(empty)", error: "productName is required" });
                continue;
            }

            const categoryName = record.category?.trim();
            if (!categoryName) {
                errors.push({ row: rowIndex, productName, error: "category is required" });
                continue;
            }

            const brandName = record.brand?.trim();
            if (!brandName) {
                errors.push({ row: rowIndex, productName, error: "brand is required" });
                continue;
            }

            const price = record.price ? Number(record.price) : 0;
            const stock = record.stock ? Number(record.stock) : 0;
            if (!Number.isFinite(price) || price < 0) {
                errors.push({ row: rowIndex, productName, error: "price must be a non-negative number" });
                continue;
            }
            if (!Number.isFinite(stock) || stock < 0 || !Number.isInteger(stock)) {
                errors.push({ row: rowIndex, productName, error: "stock must be a non-negative integer" });
                continue;
            }

            const imageUrl = record.imageUrl?.trim() || "";
            if (imageUrl && !isSafeHttpUrl(imageUrl)) {
                errors.push({ row: rowIndex, productName, error: "imageUrl must be a valid http/https URL" });
                continue;
            }

            let categoryId = categoryMap.get(categoryName.toLowerCase());
            if (!categoryId) {
                const created = await categoryModel.create({
                    categoryName,
                    categoryImage:
                        record.categoryImage && isSafeHttpUrl(record.categoryImage)
                            ? record.categoryImage
                            : `https://placehold.co/200x80?text=${encodeURIComponent(categoryName)}`,
                    categoryDescription: `Imported category: ${categoryName}`,
                });
                categoryId = created._id.toString();
                categoryMap.set(categoryName.toLowerCase(), categoryId);
            }

            let brandId = brandMap.get(brandName.toLowerCase());
            if (!brandId) {
                const created = await brandModel.create({
                    brandName,
                    brandImage: `https://placehold.co/200x80?text=${encodeURIComponent(brandName)}`,
                    brandDescription: `Imported brand: ${brandName}`,
                });
                brandId = created._id.toString();
                brandMap.set(brandName.toLowerCase(), brandId);
            }

            const isActive = record.isActive !== "false";
            const isNewArrival = record.isNewArrival === "true";
            const styles = record.style
                ? record.style
                      .split(",")
                      .map((s) => s.trim())
                      .filter((s) => ALLOWED_DRESS_STYLES.has(s))
                : [];

            const colorNameRaw = record.colorName?.trim();
            let colorId: string | null = null;
            if (colorNameRaw) {
                colorId = colorMap.get(colorNameRaw.toLowerCase()) || null;
                if (!colorId && record.colorHex && /^#([0-9a-fA-F]{3}){1,2}$/.test(record.colorHex.trim())) {
                    const created = await colorModel.create({
                        productColorName: colorNameRaw,
                        hexCode: record.colorHex.trim(),
                    });
                    colorId = created._id.toString();
                    colorMap.set(colorNameRaw.toLowerCase(), colorId);
                }
            }

            const sizeNameRaw = record.sizeName?.trim();
            let sizeId: string | null = null;
            if (sizeNameRaw) {
                sizeId = sizeMap.get(sizeNameRaw.toLowerCase()) || null;
                if (!sizeId) {
                    const nextOrder = sizeMap.size + 1;
                    const created = await sizeModel.create({
                        sizeName: sizeNameRaw,
                        displayOrder: nextOrder,
                    });
                    sizeId = created._id.toString();
                    sizeMap.set(sizeNameRaw.toLowerCase(), sizeId);
                }
            }

            const fallbackColorId = colorId || colorMap.values().next().value || null;
            const fallbackSizeId = sizeId || sizeMap.values().next().value || null;
            if (!fallbackColorId || !fallbackSizeId) {
                errors.push({
                    row: rowIndex,
                    productName,
                    error: "At least one color and size must exist or be supplied before importing.",
                });
                continue;
            }

            const productImages: { url: string; isPrimary: boolean; colorId?: string }[] = [];
            if (imageUrl) {
                const img: { url: string; isPrimary: boolean; colorId?: string } = {
                    url: imageUrl,
                    isPrimary: true,
                };
                if (colorId) img.colorId = colorId;
                productImages.push(img);
            }

            const newProduct = await productModel.create({
                productName,
                productDescription: record.productDescription?.trim() || `${productName} description`,
                categoryId,
                brandId,
                isActive,
                isNewArrival,
                style: styles as DressStyle[],
                productImages,
            });

            if (colorId && sizeId) {
                const sku = generateSku(productName, colorNameRaw || "", sizeNameRaw || "", rowIndex);
                await productVariantModel.create({
                    productId: newProduct._id,
                    colorId,
                    sizeId,
                    sku,
                    variantPrice: price,
                    stockQuantity: stock,
                    isActive: true,
                });
            } else if (colorId) {
                for (const [sizeKey, szId] of sizeMap.entries()) {
                    const sku = generateSku(productName, colorNameRaw || "", sizeKey, rowIndex);
                    await productVariantModel.create({
                        productId: newProduct._id,
                        colorId,
                        sizeId: szId,
                        sku,
                        variantPrice: price,
                        stockQuantity: stock,
                        isActive: true,
                    });
                }
            } else if (sizeId) {
                for (const [colorKey, clrId] of colorMap.entries()) {
                    const sku = generateSku(productName, colorKey, sizeNameRaw || "", rowIndex);
                    await productVariantModel.create({
                        productId: newProduct._id,
                        colorId: clrId,
                        sizeId,
                        sku,
                        variantPrice: price,
                        stockQuantity: stock,
                        isActive: true,
                    });
                }
            } else {
                const sku = generateSku(productName, "DEFAULT", "DEFAULT", rowIndex);
                await productVariantModel.create({
                    productId: newProduct._id,
                    colorId: fallbackColorId,
                    sizeId: fallbackSizeId,
                    sku,
                    variantPrice: price,
                    stockQuantity: stock,
                    isActive: true,
                });
            }

            products.push(newProduct);
        } catch (error: unknown) {
            const errMsg = error instanceof Error ? error.message : String(error);
            const pName = record?.productName?.trim() || "(unknown)";
            errors.push({ row: rowIndex, productName: pName, error: errMsg.substring(0, 500) });
            logger.error(`[BulkImport] Row ${rowIndex} failed (${pName}): ${errMsg}`);
        }
    }

    return {
        total,
        succeeded: products.length,
        failed: errors.length,
        errors,
        products,
    };
};

export default {
    addProduct,
    getAllProduct,
    getProductById,
    getRelatedProducts,
    getNewArrivals,
    getTopSelling,
    updateProduct,
    deleteProduct,
    updateStatus,
    bulkImport,
};
