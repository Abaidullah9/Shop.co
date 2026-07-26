import mongoose from "mongoose";
import { StatusCode, ApplyOnType, DiscountType } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import productModel from "../models/product.model";
import productVariantModel from "../models/productVariant.model";
import reviewModel from "../models/review.model";
import categoryModel from "../models/category.model";
import brandModel from "../models/brand.model";
import colorModel from "../models/color.model";
import sizeModel from "../models/size.model";
import { CreateProductDto } from "../utils/dtos/dtos/product.dto";
import { MESSAGES } from "../utils/helper/constants/messages";
import { ProductQuery } from "../utils/helper/helper.functions";
import saleModel from "../models/sale.model";
import { parse } from 'csv-parse/sync';

const addProduct = async (productData: CreateProductDto) => {
    const category = await categoryModel.findById(productData.categoryId);
    if (!category) throw new AppError(MESSAGES.REFERENCED_CATEGORY_NOT_FOUND, StatusCode.NOT_FOUND);
    const brand = await brandModel.findById(productData.brandId);
    if (!brand) throw new AppError(MESSAGES.REFERENCED_BRAND_NOT_FOUND, StatusCode.NOT_FOUND);

    const newProduct = await productModel.create(productData);
    return newProduct;
}

const getAllProduct = async (queryString: ProductQuery = {}, isAdmin: boolean = false) => {
    // 1. Filtering
    const queryObj = { ...queryString };
    const excludedFields = ['page', 'sort', 'limit', 'fields', 'search'];
    excludedFields.forEach(el => delete queryObj[el]);

    if (!isAdmin) {
        queryObj.isActive = true;
    } else if (queryObj.isActive !== undefined) {
        if (typeof queryObj.isActive === 'object') {
            delete queryObj.isActive;
        } else {
            queryObj.isActive = String(queryObj.isActive) === "true";
        }
    }

    // Sanitize to prevent NoSQL injection (e.g., $ne, $where)
    const sanitize = (obj: Record<string, unknown>) => {
        for (const key in obj) {
            if (key.startsWith('$')) {
                delete obj[key];
            } else if (typeof obj[key] === 'object' && obj[key] !== null) {
                sanitize(obj[key] as Record<string, unknown>);
            }
        }
    };
    sanitize(queryObj as Record<string, unknown>);

    // Handle Search AFTER sanitize to preserve $regex
    if (queryString.search) {
        queryObj.productName = { $regex: queryString.search, $options: 'i' };
    }

    let matchQuery: Record<string, any> = { ...queryObj, isDeleted: false };

    let priceMatch: any = {};
    for (const key in matchQuery) {
        if (key.startsWith('price[')) {
            const op = key.match(/price\[(.*)\]/)?.[1]; // e.g. gte, lte
            if (op) {
                priceMatch[`$${op}`] = Number(matchQuery[key]);
            }
            delete matchQuery[key];
        }
    }

    // Also handle if they sent nested object correctly
    if (matchQuery.price && typeof matchQuery.price === 'object') {
        const priceObj = matchQuery.price as Record<string, any>;
        for (const op in priceObj) {
            priceMatch[op.startsWith('$') ? op : `$${op}`] = Number(priceObj[op]);
        }
        delete matchQuery.price;
    }

    if (matchQuery.categoryId) {
        if (typeof matchQuery.categoryId === 'string') {
            if (mongoose.Types.ObjectId.isValid(matchQuery.categoryId)) {
                matchQuery.categoryId = new mongoose.Types.ObjectId(matchQuery.categoryId);
            } else {
                delete matchQuery.categoryId;
            }
        }
    }

    let variantMatch: any = {};
    if (matchQuery.colorId) {
        variantMatch["variants.colorId"] = new mongoose.Types.ObjectId(matchQuery.colorId as string);
        delete matchQuery.colorId;
    }
    if (matchQuery.sizeId) {
        variantMatch["variants.sizeId"] = new mongoose.Types.ObjectId(matchQuery.sizeId as string);
        delete matchQuery.sizeId;
    }

    const pipeline: any[] = [
        { $match: matchQuery },
        {
            $lookup: {
                from: "productvariants",
                localField: "_id",
                foreignField: "productId",
                as: "variants"
            }
        },
        {
            $addFields: {
                price: {
                    $ifNull: [{ $min: "$variants.variantPrice" }, null]
                },
                totalStock: {
                    $sum: "$variants.stockQuantity"
                }
            }
        }
    ];

    if (Object.keys(variantMatch).length > 0) {
        pipeline.push({ $match: variantMatch });
    }

    pipeline.push({
        $project: {
            variants: 0 // exclude variants array to keep payload small
        }
    });

    if (Object.keys(priceMatch).length > 0) {
        pipeline.push({ $match: { price: priceMatch } });
    }

    // 2. Sorting
    let sortObj: any = { createdAt: -1 };
    if (queryString.sort) {
        sortObj = {};
        queryString.sort.split(',').forEach(field => {
            if (field === 'top-selling') {
                sortObj['totalSold'] = -1;
            } else if (field.startsWith('-')) {
                sortObj[field.substring(1)] = -1;
            } else {
                sortObj[field] = 1;
            }
        });
    }
    pipeline.push({ $sort: sortObj });

    // 4. Pagination
    const page = parseInt(queryString.page || '1', 10) || 1;
    const limit = parseInt(queryString.limit || '10', 10) || 10;
    const skip = (page - 1) * limit;

    pipeline.push({
        $facet: {
            metadata: [{ $count: "total" }],
            data: [{ $skip: skip }, { $limit: limit }]
        }
    });

    // Execute aggregation
    const results = await productModel.aggregate(pipeline);
    const totalDocuments = results[0]?.metadata[0]?.total || 0;
    let products = results[0]?.data || [];
    const totalPages = Math.ceil(totalDocuments / limit);

    // Apply active sales logic
    const activeSales = await saleModel.find({
        isActive: true,
        startDate: { $lte: new Date() },
        endDate: { $gte: new Date() }
    });

    if (activeSales.length > 0) {
        products = products.map((product: any) => {
            let bestDiscountAmt = 0;
            let itemPrice = product.price;

            for (const sale of activeSales) {
                let applies = false;
                if (sale.applyOn === ApplyOnType.PRODUCT && sale.productIds?.some((id: any) => id.toString() === product._id.toString())) applies = true;
                if (sale.applyOn === ApplyOnType.CATEGORY && sale.categoryIds?.some((id: any) => id.toString() === product.categoryId.toString())) applies = true;
                if (sale.applyOn === ApplyOnType.BRAND && sale.brandIds?.some((id: any) => id.toString() === product.brandId.toString())) applies = true;
                if (sale.applyOn === ApplyOnType.EVERYTHING) applies = true;

                if (applies) {
                    let discountAmt = 0;
                    if (sale.discountType === DiscountType.FIXED) {
                        discountAmt = sale.discountValue;
                    } else if (sale.discountType === DiscountType.PERCENTAGE) {
                        discountAmt = itemPrice * (sale.discountValue / 100);
                    }
                    if (discountAmt > bestDiscountAmt) bestDiscountAmt = discountAmt;
                }
            }

            if (bestDiscountAmt > itemPrice) bestDiscountAmt = itemPrice;
            
            if (bestDiscountAmt > 0) {
                product.originalPrice = itemPrice;
                product.price = itemPrice - bestDiscountAmt;
                product.discountPercentage = Math.round((bestDiscountAmt / itemPrice) * 100);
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
        products // Keep for backwards compatibility
    };
}

const getProductById = async (_id: string, isAdmin: boolean = false) => {
    const productById = await productModel.findOne({ _id, isDeleted: false }).populate("categoryId").lean();
    if (!productById) throw new AppError(MESSAGES.PRODUCT_NOT_FOUND, StatusCode.NOT_FOUND);

    const variantQuery: any = { productId: _id };
    if (!isAdmin) {
        variantQuery.isActive = true;
    }

    const variants = await productVariantModel.find(variantQuery).populate("colorId").populate("sizeId");
    const reviews = await reviewModel.find({ productId: _id }).populate("userId", "userName userEmail");

    // Apply active sales logic
    const activeSales = await saleModel.find({
        isActive: true,
        startDate: { $lte: new Date() },
        endDate: { $gte: new Date() }
    });

    let productPayload: any = { ...productById, variants, reviews };
    if (activeSales.length > 0) {
        let bestDiscountAmt = 0;
        let itemPrice = variants.length > 0 ? Math.min(...variants.map(v => v.variantPrice)) : 0;
        
        for (const sale of activeSales) {
            let applies = false;
            if (sale.applyOn === ApplyOnType.PRODUCT && sale.productIds?.some((id: any) => id.toString() === productById._id.toString())) applies = true;
            if (sale.applyOn === ApplyOnType.CATEGORY && sale.categoryIds?.some((id: any) => id.toString() === productById.categoryId.toString())) applies = true;
            if (sale.applyOn === ApplyOnType.BRAND && sale.brandIds?.some((id: any) => id.toString() === productById.brandId.toString())) applies = true;
            if (sale.applyOn === ApplyOnType.EVERYTHING) applies = true;

            if (applies) {
                let discountAmt = 0;
                if (sale.discountType === DiscountType.FIXED) {
                    discountAmt = sale.discountValue;
                } else if (sale.discountType === DiscountType.PERCENTAGE) {
                    discountAmt = itemPrice * (sale.discountValue / 100);
                }
                if (discountAmt > bestDiscountAmt) bestDiscountAmt = discountAmt;
            }
        }
        
        if (bestDiscountAmt > itemPrice) bestDiscountAmt = itemPrice;
        if (bestDiscountAmt > 0) {
            productPayload.originalPrice = itemPrice;
            productPayload.price = itemPrice - bestDiscountAmt;
            productPayload.discountPercentage = Math.round((bestDiscountAmt / itemPrice) * 100);
        } else {
            productPayload.price = itemPrice;
        }
    } else {
        productPayload.price = variants.length > 0 ? Math.min(...variants.map(v => v.variantPrice)) : 0;
    }

    return productPayload;
}

const getRelatedProducts = async (categoryId: string, currentProductId: string) => {
    const pipeline: any[] = [
        { $match: { categoryId: new mongoose.Types.ObjectId(categoryId), _id: { $ne: new mongoose.Types.ObjectId(currentProductId) }, isActive: true, isDeleted: false } },
        {
            $lookup: {
                from: "productvariants",
                localField: "_id",
                foreignField: "productId",
                as: "variants"
            }
        },
        {
            $addFields: {
                totalStock: { $sum: "$variants.stockQuantity" },
                price: { $ifNull: [{ $min: "$variants.variantPrice" }, null] }
            }
        },
        { $match: { totalStock: { $gt: 0 } } },
        { $project: { variants: 0 } },
        { $limit: 4 }
    ];
    const relatedProducts = await productModel.aggregate(pipeline);
    return relatedProducts;
}

const getNewArrivals = async () => {
    const pipeline: any[] = [
        { $match: { isActive: true, isDeleted: false, isNewArrival: true } },
        {
            $lookup: {
                from: "productvariants",
                localField: "_id",
                foreignField: "productId",
                as: "variants"
            }
        },
        {
            $addFields: {
                totalStock: { $sum: "$variants.stockQuantity" },
                price: { $ifNull: [{ $min: "$variants.variantPrice" }, null] }
            }
        },
        { $match: { totalStock: { $gt: 0 } } },
        { $project: { variants: 0 } },
        { $sort: { createdAt: -1 } },
        { $limit: 10 }
    ];
    const newProducts = await productModel.aggregate(pipeline);
    return newProducts;
}

const getTopSelling = async () => {
    const pipeline: any[] = [
        { $match: { isActive: true, isDeleted: false } },
        {
            $lookup: {
                from: "productvariants",
                localField: "_id",
                foreignField: "productId",
                as: "variants"
            }
        },
        {
            $addFields: {
                totalStock: { $sum: "$variants.stockQuantity" },
                price: { $ifNull: [{ $min: "$variants.variantPrice" }, null] }
            }
        },
        { $match: { totalStock: { $gt: 0 } } },
        { $project: { variants: 0 } },
        { $sort: { totalSold: -1 } },
        { $limit: 10 }
    ];
    const topSellingProducts = await productModel.aggregate(pipeline);
    return topSellingProducts;
}

const updateProduct = async (_id: string, updateData: Partial<CreateProductDto>) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);

    const updatedProduct = await productModel.findByIdAndUpdate(_id, updateData, { returnDocument: 'after' });
    if (!updatedProduct) throw new AppError(MESSAGES.PRODUCT_NOT_FOUND, StatusCode.NOT_FOUND);

    return updatedProduct;
}

const deleteProduct = async (_id: string) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);

    const deletedProduct = await productModel.findByIdAndUpdate(_id, { isDeleted: true }, { returnDocument: 'after' });
    if (!deletedProduct) throw new AppError(MESSAGES.PRODUCT_NOT_FOUND, StatusCode.NOT_FOUND);

    await productVariantModel.updateMany({ productId: _id }, { isDeleted: true, isActive: false });

    return deletedProduct;
}

const updateStatus = async (_id: string, isActive: boolean) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);

    const updatedProduct = await productModel.findByIdAndUpdate(_id, { isActive }, { returnDocument: 'after' });
    if (!updatedProduct) throw new AppError(MESSAGES.PRODUCT_NOT_FOUND, StatusCode.NOT_FOUND);

    return updatedProduct;
}

// ── Helper: Generate a unique SKU ──
const generateSku = (productName: string, colorName: string, sizeName: string, index: number): string => {
    const prefix = productName
        .replace(/[^a-zA-Z0-9]/g, '')
        .substring(0, 6)
        .toUpperCase();
    const colorPart = colorName.substring(0, 3).toUpperCase();
    const sizePart = sizeName.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    const ts = Date.now().toString(36).toUpperCase();
    return `${prefix}-${colorPart}-${sizePart}-${ts}-${index}`;
};

// ═══════════════════════════════════════════════════════════════════
//  Bulk Import — CSV Product Import
// ═══════════════════════════════════════════════════════════════════
//
// Expected CSV columns:
//   productName*     – Product name (required)
//   category*        – Category name (case-insensitive match, auto-created if missing)
//   brand*           – Brand name (case-insensitive match, auto-created if missing)
//   price            – Variant price (default 0)
//   stock            – Stock quantity (default 0)
//   productDescription – Product description (default '')
//   isActive         – 'true' or 'false' (default 'true')
//   isNewArrival     – 'true' or 'false' (default 'false')
//   style            – Comma-separated dress styles (e.g. "Casual, Formal")
//   imageUrl         – Primary product image URL
//   colorName        – Color name (resolved from Color collection, first color used)
//   colorHex         – Hex code for color (used if colorName not found)
//   sizeName         – Size name (resolved from Size collection)
//
// Returns: { total, succeeded, failed, errors[], products[] }
// ═══════════════════════════════════════════════════════════════════
const bulkImport = async (csvBuffer: Buffer): Promise<{
    total: number;
    succeeded: number;
    failed: number;
    errors: { row: number; productName: string; error: string }[];
    products: any[];
}> => {
    const records = parse(csvBuffer, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        relax_column_count: true,
    });

    const rawRows = records as Record<string, string>[];
    const total = rawRows.length;
    const errors: { row: number; productName: string; error: string }[] = [];
    const products: any[] = [];
    let rowIndex = 0;

    // Pre-load all categories, brands, colors, sizes into maps for fast lookup
    const [allCategories, allBrands, allColors, allSizes] = await Promise.all([
        categoryModel.find({}).lean() as unknown as any[],
        brandModel.find({}).lean() as unknown as any[],
        colorModel.find({}).lean() as unknown as any[],
        sizeModel.find({}).sort({ displayOrder: 1 }).lean() as unknown as any[],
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

    for (const record of rawRows) {
        rowIndex++;
        try {
            const productName = record.productName?.trim();
            if (!productName) {
                errors.push({ row: rowIndex, productName: '(empty)', error: 'productName is required' });
                continue;
            }

            // ── Resolve category ──
            const categoryName = record.category?.trim();
            if (!categoryName) {
                errors.push({ row: rowIndex, productName, error: 'category is required' });
                continue;
            }
            let categoryId = categoryMap.get(categoryName.toLowerCase());
            if (!categoryId) {
                // Auto-create category
                const created = await categoryModel.create({
                    categoryName,
                    categoryImage: record.categoryImage || 'https://placehold.co/200x80?text=' + encodeURIComponent(categoryName),
                    categoryDescription: `Imported category: ${categoryName}`,
                });
                categoryId = created._id.toString();
                categoryMap.set(categoryName.toLowerCase(), categoryId);
            }

            // ── Resolve brand ──
            const brandName = record.brand?.trim();
            if (!brandName) {
                errors.push({ row: rowIndex, productName, error: 'brand is required' });
                continue;
            }
            let brandId = brandMap.get(brandName.toLowerCase());
            if (!brandId) {
                // Auto-create brand
                const created = await brandModel.create({
                    brandName,
                    brandImage: 'https://placehold.co/200x80?text=' + encodeURIComponent(brandName),
                    brandDescription: `Imported brand: ${brandName}`,
                });
                brandId = created._id.toString();
                brandMap.set(brandName.toLowerCase(), brandId);
            }

            // ── Parse optional fields ──
            const price = record.price ? Number(record.price) : 0;
            const stock = record.stock ? Number(record.stock) : 0;
            const isActive = record.isActive !== 'false';
            const isNewArrival = record.isNewArrival === 'true';
            const styles = record.style
                ? record.style.split(',').map((s: string) => s.trim()).filter(Boolean)
                : [];
            const imageUrl = record.imageUrl?.trim() || '';

            // ── Resolve color ──
            const colorNameRaw = record.colorName?.trim();
            let colorId: string | null = null;
            if (colorNameRaw) {
                colorId = colorMap.get(colorNameRaw.toLowerCase()) || null;
                if (!colorId && record.colorHex) {
                    // Auto-create color
                    const created = await colorModel.create({
                        productColorName: colorNameRaw,
                        hexCode: record.colorHex.trim(),
                    });
                    colorId = created._id.toString();
                    colorMap.set(colorNameRaw.toLowerCase(), colorId);
                }
            }

            // ── Resolve size ──
            const sizeNameRaw = record.sizeName?.trim();
            let sizeId: string | null = null;
            if (sizeNameRaw) {
                sizeId = sizeMap.get(sizeNameRaw.toLowerCase()) || null;
                if (!sizeId) {
                    // Auto-create size
                    const nextOrder = allSizes.length + 1;
                    const created = await sizeModel.create({
                        sizeName: sizeNameRaw,
                        displayOrder: nextOrder,
                    });
                    sizeId = created._id.toString();
                    sizeMap.set(sizeNameRaw.toLowerCase(), sizeId);
                }
            }

            // ── Build product images ──
            const productImages: any[] = [];
            if (imageUrl) {
                const img: any = { url: imageUrl, isPrimary: true };
                if (colorId) img.colorId = colorId;
                productImages.push(img);
            }

            // ── Create product (slug is auto-generated by the pre-save hook) ──
            const newProduct = await productModel.create({
                productName,
                productDescription: record.productDescription?.trim() || '',
                categoryId,
                brandId,
                isActive,
                isNewArrival,
                style: styles as any,
                productImages,
            });

            // ── Create variant(s) ──
            if (colorId && sizeId) {
                // Full variant with color + size
                const sku = generateSku(productName, colorNameRaw || '', sizeNameRaw || '', rowIndex);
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
                // Variant with color only — create one per available size
                for (const [sizeKey, szId] of sizeMap.entries()) {
                    const sku = generateSku(productName, colorNameRaw || '', sizeKey, rowIndex);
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
                // Variant with size only — create one per available color
                for (const [colorKey, clrId] of colorMap.entries()) {
                    const sku = generateSku(productName, colorKey, sizeNameRaw || '', rowIndex);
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
                // No color/size — create a single default variant using first available color and size
                const fallbackColorId = colorMap.values().next().value || null;
                const fallbackSizeId = sizeMap.values().next().value || null;
                if (fallbackColorId && fallbackSizeId) {
                    const sku = generateSku(productName, 'DEFAULT', 'DEFAULT', rowIndex);
                    await productVariantModel.create({
                        productId: newProduct._id,
                        colorId: fallbackColorId,
                        sizeId: fallbackSizeId,
                        sku,
                        variantPrice: price,
                        stockQuantity: stock,
                        isActive: true,
                    });
                } else {
                    // No colors or sizes exist at all — create a variant without (last resort)
                    const sku = generateSku(productName, 'GEN', 'GEN', rowIndex);
                    // Bypass Mongoose validation for this edge case
                    const VariantModel = productVariantModel;
                    const doc = new VariantModel({
                        productId: newProduct._id,
                        sku,
                        variantPrice: price,
                        stockQuantity: stock,
                        isActive: true,
                    });
                    // Manually set required fields to empty ObjectIds to satisfy schema
                    doc.$set('colorId', new mongoose.Types.ObjectId());
                    doc.$set('sizeId', new mongoose.Types.ObjectId());
                    await doc.save();
                }
            }

            products.push(newProduct);
        } catch (error: any) {
            const errMsg = error?.message || error?.toString() || 'Unknown error';
            const pName = record?.productName?.trim() || '(unknown)';
            errors.push({ row: rowIndex, productName: pName, error: errMsg.substring(0, 500) });
            console.error(`[BulkImport] Row ${rowIndex} failed: ${pName} — ${errMsg}`);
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
    bulkImport
}
