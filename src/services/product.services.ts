import mongoose from "mongoose";
import { StatusCode } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import productModel from "../models/product.model";
import productVariantModel from "../models/productVariant.model";
import reviewModel from "../models/review.model";
import categoryModel from "../models/category.model";
import brandModel from "../models/brand.model";
import { CreateProductDto } from "../utils/dtos/dtos/product.dto";
import { MESSAGES } from "../utils/helper/constants/messages";
import { ProductQuery } from "../utils/helper/helper.functions";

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
            matchQuery.categoryId = new mongoose.Types.ObjectId(matchQuery.categoryId);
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
            if (field.startsWith('-')) {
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
    const products = results[0]?.data || [];
    const totalPages = Math.ceil(totalDocuments / limit);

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

    return { ...productById, variants, reviews };
}

const getRelatedProducts = async (categoryId: string, currentProductId: string) => {
    const relatedProducts = await productModel.find({ categoryId, _id: { $ne: currentProductId }, isActive: true }).limit(4);
    return relatedProducts;
}

const getNewArrivals = async () => {
    const newProducts = await productModel.find({ isNewArrival: true, isActive: true });
    return newProducts;
}

const getTopSelling = async () => {
    const topSellingProducts = await productModel.find({ isActive: true }).sort({ totalSold: -1 }).limit(10);
    return topSellingProducts;
}

const updateProduct = async (_id: string, updateData: Partial<CreateProductDto>) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);

    const updatedProduct = await productModel.findByIdAndUpdate(_id, updateData, { new: true });
    if (!updatedProduct) throw new AppError(MESSAGES.PRODUCT_NOT_FOUND, StatusCode.NOT_FOUND);

    return updatedProduct;
}

const deleteProduct = async (_id: string) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);

    const deletedProduct = await productModel.findByIdAndUpdate(_id, { isDeleted: true }, { new: true });
    if (!deletedProduct) throw new AppError(MESSAGES.PRODUCT_NOT_FOUND, StatusCode.NOT_FOUND);

    await productVariantModel.updateMany({ productId: _id }, { isDeleted: true, isActive: false });

    return deletedProduct;
}

const updateStatus = async (_id: string, isActive: boolean) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);

    const updatedProduct = await productModel.findByIdAndUpdate(_id, { isActive }, { new: true });
    if (!updatedProduct) throw new AppError(MESSAGES.PRODUCT_NOT_FOUND, StatusCode.NOT_FOUND);

    return updatedProduct;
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
    updateStatus
}

