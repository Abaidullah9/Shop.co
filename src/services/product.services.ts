import mongoose from "mongoose";
import { StatusCode, ApplyOnType, DiscountType } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import productModel from "../models/product.model";
import productVariantModel from "../models/productVariant.model";
import reviewModel from "../models/review.model";
import categoryModel from "../models/category.model";
import brandModel from "../models/brand.model";
import { CreateProductDto } from "../utils/dtos/dtos/product.dto";
import { MESSAGES } from "../utils/helper/constants/messages";
import { ProductQuery } from "../utils/helper/helper.functions";
import saleModel from "../models/sale.model";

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

import { parse } from 'csv-parse/sync';

const bulkImport = async (csvBuffer: Buffer) => {
    const records = parse(csvBuffer, {
        columns: true,
        skip_empty_lines: true
    });

    const products = [];
    for (const record of records as any[]) {
        try {
            let categoryId = record.categoryId;
            let brandId = record.brandId;

            if (!categoryId && record.category) {
                const category = await categoryModel.findOne({ categoryName: { $regex: new RegExp(`^${record.category}$`, 'i') } });
                if (category) categoryId = category._id;
            }
            if (!brandId && record.brand) {
                const brand = await brandModel.findOne({ brandName: { $regex: new RegExp(`^${record.brand}$`, 'i') } });
                if (brand) brandId = brand._id;
            }

            if (!categoryId || !brandId) continue;

            const newProduct = new productModel({
                productName: record.productName,
                productDescription: record.productDescription || '',
                categoryId: categoryId,
                brandId: brandId,
                isActive: record.isActive !== 'false',
                isNewArrival: record.isNewArrival === 'true',
                style: record.style ? record.style.split(',').map((s: string) => s.trim()) : [],
                productImages: record.imageUrl ? [{ url: record.imageUrl, isPrimary: true }] : []
            });

            await newProduct.save();

            // Create a dummy variant so the product is visible and has a price
            const dummyVariant = new productVariantModel({
                productId: newProduct._id,
                variantPrice: record.price ? Number(record.price) : 0,
                stockQuantity: record.stock ? Number(record.stock) : 0,
                isActive: true
            });
            await dummyVariant.save();

            products.push(newProduct);
        } catch (error) {
            console.error('Error importing row:', record, error);
            // continue importing others
        }
    }

    let results = products;

    // Apply active sales logic
    const activeSales = await saleModel.find({
        isActive: true,
        startDate: { $lte: new Date() },
        endDate: { $gte: new Date() }
    });

    if (activeSales.length > 0) {
        results = results.map((product: any) => {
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

    return results;
}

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

