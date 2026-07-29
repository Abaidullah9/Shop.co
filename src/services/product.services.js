"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const enum_1 = require("../utils/helper/constants/enum");
const AppError_1 = require("../utils/helper/AppError");
const product_model_1 = __importDefault(require("../models/product.model"));
const productVariant_model_1 = __importDefault(require("../models/productVariant.model"));
const review_model_1 = __importDefault(require("../models/review.model"));
const category_model_1 = __importDefault(require("../models/category.model"));
const brand_model_1 = __importDefault(require("../models/brand.model"));
const messages_1 = require("../utils/helper/constants/messages");
const sale_model_1 = __importDefault(require("../models/sale.model"));
const addProduct = async (productData) => {
    const category = await category_model_1.default.findById(productData.categoryId);
    if (!category)
        throw new AppError_1.AppError(messages_1.MESSAGES.REFERENCED_CATEGORY_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    const brand = await brand_model_1.default.findById(productData.brandId);
    if (!brand)
        throw new AppError_1.AppError(messages_1.MESSAGES.REFERENCED_BRAND_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    const newProduct = await product_model_1.default.create(productData);
    return newProduct;
};
const getAllProduct = async (queryString = {}, isAdmin = false) => {
    // 1. Filtering
    const queryObj = { ...queryString };
    const excludedFields = ['page', 'sort', 'limit', 'fields', 'search'];
    excludedFields.forEach(el => delete queryObj[el]);
    if (!isAdmin) {
        queryObj.isActive = true;
    }
    else if (queryObj.isActive !== undefined) {
        if (typeof queryObj.isActive === 'object') {
            delete queryObj.isActive;
        }
        else {
            queryObj.isActive = String(queryObj.isActive) === "true";
        }
    }
    // Sanitize to prevent NoSQL injection (e.g., $ne, $where)
    const sanitize = (obj) => {
        for (const key in obj) {
            if (key.startsWith('$')) {
                delete obj[key];
            }
            else if (typeof obj[key] === 'object' && obj[key] !== null) {
                sanitize(obj[key]);
            }
        }
    };
    sanitize(queryObj);
    // Handle Search AFTER sanitize to preserve $regex
    if (queryString.search) {
        queryObj.productName = { $regex: queryString.search, $options: 'i' };
    }
    let matchQuery = { ...queryObj, isDeleted: false };
    let priceMatch = {};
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
        const priceObj = matchQuery.price;
        for (const op in priceObj) {
            priceMatch[op.startsWith('$') ? op : `$${op}`] = Number(priceObj[op]);
        }
        delete matchQuery.price;
    }
    if (matchQuery.categoryId) {
        if (typeof matchQuery.categoryId === 'string') {
            if (mongoose_1.default.Types.ObjectId.isValid(matchQuery.categoryId)) {
                matchQuery.categoryId = new mongoose_1.default.Types.ObjectId(matchQuery.categoryId);
            }
            else {
                delete matchQuery.categoryId;
            }
        }
    }
    let variantMatch = {};
    if (matchQuery.colorId) {
        variantMatch["variants.colorId"] = new mongoose_1.default.Types.ObjectId(matchQuery.colorId);
        delete matchQuery.colorId;
    }
    if (matchQuery.sizeId) {
        variantMatch["variants.sizeId"] = new mongoose_1.default.Types.ObjectId(matchQuery.sizeId);
        delete matchQuery.sizeId;
    }
    const pipeline = [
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
    let sortObj = { createdAt: -1 };
    if (queryString.sort) {
        sortObj = {};
        queryString.sort.split(',').forEach(field => {
            if (field === 'top-selling') {
                sortObj['totalSold'] = -1;
            }
            else if (field.startsWith('-')) {
                sortObj[field.substring(1)] = -1;
            }
            else {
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
    const results = await product_model_1.default.aggregate(pipeline);
    const totalDocuments = results[0]?.metadata[0]?.total || 0;
    let products = results[0]?.data || [];
    const totalPages = Math.ceil(totalDocuments / limit);
    // Apply active sales logic
    const activeSales = await sale_model_1.default.find({
        isActive: true,
        startDate: { $lte: new Date() },
        endDate: { $gte: new Date() }
    });
    if (activeSales.length > 0) {
        products = products.map((product) => {
            let bestDiscountAmt = 0;
            let itemPrice = product.price;
            for (const sale of activeSales) {
                let applies = false;
                if (sale.applyOn === enum_1.ApplyOnType.PRODUCT && sale.productIds?.some((id) => id.toString() === product._id.toString()))
                    applies = true;
                if (sale.applyOn === enum_1.ApplyOnType.CATEGORY && sale.categoryIds?.some((id) => id.toString() === product.categoryId.toString()))
                    applies = true;
                if (sale.applyOn === enum_1.ApplyOnType.BRAND && sale.brandIds?.some((id) => id.toString() === product.brandId.toString()))
                    applies = true;
                if (sale.applyOn === enum_1.ApplyOnType.EVERYTHING)
                    applies = true;
                if (applies) {
                    let discountAmt = 0;
                    if (sale.discountType === enum_1.DiscountType.FIXED) {
                        discountAmt = sale.discountValue;
                    }
                    else if (sale.discountType === enum_1.DiscountType.PERCENTAGE) {
                        discountAmt = itemPrice * (sale.discountValue / 100);
                    }
                    if (discountAmt > bestDiscountAmt)
                        bestDiscountAmt = discountAmt;
                }
            }
            if (bestDiscountAmt > itemPrice)
                bestDiscountAmt = itemPrice;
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
};
const getProductById = async (_id, isAdmin = false) => {
    const productById = await product_model_1.default.findOne({ _id, isDeleted: false }).populate("categoryId").lean();
    if (!productById)
        throw new AppError_1.AppError(messages_1.MESSAGES.PRODUCT_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    const variantQuery = { productId: _id };
    if (!isAdmin) {
        variantQuery.isActive = true;
    }
    const variants = await productVariant_model_1.default.find(variantQuery).populate("colorId").populate("sizeId");
    const reviews = await review_model_1.default.find({ productId: _id }).populate("userId", "userName userEmail");
    // Apply active sales logic
    const activeSales = await sale_model_1.default.find({
        isActive: true,
        startDate: { $lte: new Date() },
        endDate: { $gte: new Date() }
    });
    let productPayload = { ...productById, variants, reviews };
    if (activeSales.length > 0) {
        let bestDiscountAmt = 0;
        let itemPrice = variants.length > 0 ? Math.min(...variants.map(v => v.variantPrice)) : 0;
        for (const sale of activeSales) {
            let applies = false;
            if (sale.applyOn === enum_1.ApplyOnType.PRODUCT && sale.productIds?.some((id) => id.toString() === productById._id.toString()))
                applies = true;
            if (sale.applyOn === enum_1.ApplyOnType.CATEGORY && sale.categoryIds?.some((id) => id.toString() === productById.categoryId.toString()))
                applies = true;
            if (sale.applyOn === enum_1.ApplyOnType.BRAND && sale.brandIds?.some((id) => id.toString() === productById.brandId.toString()))
                applies = true;
            if (sale.applyOn === enum_1.ApplyOnType.EVERYTHING)
                applies = true;
            if (applies) {
                let discountAmt = 0;
                if (sale.discountType === enum_1.DiscountType.FIXED) {
                    discountAmt = sale.discountValue;
                }
                else if (sale.discountType === enum_1.DiscountType.PERCENTAGE) {
                    discountAmt = itemPrice * (sale.discountValue / 100);
                }
                if (discountAmt > bestDiscountAmt)
                    bestDiscountAmt = discountAmt;
            }
        }
        if (bestDiscountAmt > itemPrice)
            bestDiscountAmt = itemPrice;
        if (bestDiscountAmt > 0) {
            productPayload.originalPrice = itemPrice;
            productPayload.price = itemPrice - bestDiscountAmt;
            productPayload.discountPercentage = Math.round((bestDiscountAmt / itemPrice) * 100);
        }
        else {
            productPayload.price = itemPrice;
        }
    }
    else {
        productPayload.price = variants.length > 0 ? Math.min(...variants.map(v => v.variantPrice)) : 0;
    }
    return productPayload;
};
const getRelatedProducts = async (categoryId, currentProductId) => {
    const pipeline = [
        { $match: { categoryId: new mongoose_1.default.Types.ObjectId(categoryId), _id: { $ne: new mongoose_1.default.Types.ObjectId(currentProductId) }, isActive: true, isDeleted: false } },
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
    const relatedProducts = await product_model_1.default.aggregate(pipeline);
    return relatedProducts;
};
const getNewArrivals = async () => {
    const pipeline = [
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
    const newProducts = await product_model_1.default.aggregate(pipeline);
    return newProducts;
};
const getTopSelling = async () => {
    const pipeline = [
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
    const topSellingProducts = await product_model_1.default.aggregate(pipeline);
    return topSellingProducts;
};
const updateProduct = async (_id, updateData) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const updatedProduct = await product_model_1.default.findByIdAndUpdate(_id, updateData, { returnDocument: 'after' });
    if (!updatedProduct)
        throw new AppError_1.AppError(messages_1.MESSAGES.PRODUCT_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return updatedProduct;
};
const deleteProduct = async (_id) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const deletedProduct = await product_model_1.default.findByIdAndUpdate(_id, { isDeleted: true }, { returnDocument: 'after' });
    if (!deletedProduct)
        throw new AppError_1.AppError(messages_1.MESSAGES.PRODUCT_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    await productVariant_model_1.default.updateMany({ productId: _id }, { isDeleted: true, isActive: false });
    return deletedProduct;
};
const updateStatus = async (_id, isActive) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const updatedProduct = await product_model_1.default.findByIdAndUpdate(_id, { isActive }, { returnDocument: 'after' });
    if (!updatedProduct)
        throw new AppError_1.AppError(messages_1.MESSAGES.PRODUCT_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return updatedProduct;
};
const sync_1 = require("csv-parse/sync");
const bulkImport = async (csvBuffer) => {
    const records = (0, sync_1.parse)(csvBuffer, {
        columns: true,
        skip_empty_lines: true
    });
    const products = [];
    for (const record of records) {
        try {
            let categoryId = record.categoryId;
            let brandId = record.brandId;
            if (!categoryId && record.category) {
                const category = await category_model_1.default.findOne({ categoryName: { $regex: new RegExp(`^${record.category}$`, 'i') } });
                if (category)
                    categoryId = category._id;
            }
            if (!brandId && record.brand) {
                const brand = await brand_model_1.default.findOne({ brandName: { $regex: new RegExp(`^${record.brand}$`, 'i') } });
                if (brand)
                    brandId = brand._id;
            }
            if (!categoryId || !brandId)
                continue;
            const newProduct = new product_model_1.default({
                productName: record.productName,
                productDescription: record.productDescription || '',
                categoryId: categoryId,
                brandId: brandId,
                isActive: record.isActive !== 'false',
                isNewArrival: record.isNewArrival === 'true',
                style: record.style ? record.style.split(',').map((s) => s.trim()) : [],
                productImages: record.imageUrl ? [{ url: record.imageUrl, isPrimary: true }] : []
            });
            await newProduct.save();
            // Create a dummy variant so the product is visible and has a price
            const dummyVariant = new productVariant_model_1.default({
                productId: newProduct._id,
                variantPrice: record.price ? Number(record.price) : 0,
                stockQuantity: record.stock ? Number(record.stock) : 0,
                isActive: true
            });
            await dummyVariant.save();
            products.push(newProduct);
        }
        catch (error) {
            console.error('Error importing row:', record, error);
            // continue importing others
        }
    }
    let results = products;
    // Apply active sales logic
    const activeSales = await sale_model_1.default.find({
        isActive: true,
        startDate: { $lte: new Date() },
        endDate: { $gte: new Date() }
    });
    if (activeSales.length > 0) {
        results = results.map((product) => {
            let bestDiscountAmt = 0;
            let itemPrice = product.price;
            for (const sale of activeSales) {
                let applies = false;
                if (sale.applyOn === enum_1.ApplyOnType.PRODUCT && sale.productIds?.some((id) => id.toString() === product._id.toString()))
                    applies = true;
                if (sale.applyOn === enum_1.ApplyOnType.CATEGORY && sale.categoryIds?.some((id) => id.toString() === product.categoryId.toString()))
                    applies = true;
                if (sale.applyOn === enum_1.ApplyOnType.BRAND && sale.brandIds?.some((id) => id.toString() === product.brandId.toString()))
                    applies = true;
                if (sale.applyOn === enum_1.ApplyOnType.EVERYTHING)
                    applies = true;
                if (applies) {
                    let discountAmt = 0;
                    if (sale.discountType === enum_1.DiscountType.FIXED) {
                        discountAmt = sale.discountValue;
                    }
                    else if (sale.discountType === enum_1.DiscountType.PERCENTAGE) {
                        discountAmt = itemPrice * (sale.discountValue / 100);
                    }
                    if (discountAmt > bestDiscountAmt)
                        bestDiscountAmt = discountAmt;
                }
            }
            if (bestDiscountAmt > itemPrice)
                bestDiscountAmt = itemPrice;
            if (bestDiscountAmt > 0) {
                product.originalPrice = itemPrice;
                product.price = itemPrice - bestDiscountAmt;
                product.discountPercentage = Math.round((bestDiscountAmt / itemPrice) * 100);
            }
            return product;
        });
    }
    return results;
};
exports.default = {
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
};
//# sourceMappingURL=product.services.js.map