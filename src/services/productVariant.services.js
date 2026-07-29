"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const productVariant_model_1 = __importDefault(require("../models/productVariant.model"));
const product_model_1 = __importDefault(require("../models/product.model"));
const color_model_1 = __importDefault(require("../models/color.model"));
const size_model_1 = __importDefault(require("../models/size.model"));
const messages_1 = require("../utils/helper/constants/messages");
const AppError_1 = require("../utils/helper/AppError");
const enum_1 = require("../utils/helper/constants/enum");
const service_helpers_1 = require("../utils/helper/service.helpers");
const addProductVariant = async (productVariantData) => {
    // 1. Reference Validation
    const product = await product_model_1.default.findById(productVariantData.productId);
    if (!product)
        throw new AppError_1.AppError(messages_1.MESSAGES.REFERENCED_PRODUCT_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    if (productVariantData.colorId) {
        const color = await color_model_1.default.findById(productVariantData.colorId);
        if (!color)
            throw new AppError_1.AppError(messages_1.MESSAGES.REFERENCED_COLOR_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    }
    if (productVariantData.sizeId) {
        const size = await size_model_1.default.findById(productVariantData.sizeId);
        if (!size)
            throw new AppError_1.AppError(messages_1.MESSAGES.REFERENCED_SIZE_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    }
    // 2. SKU Uniqueness
    const existingSku = await productVariant_model_1.default.findOne({ sku: productVariantData.sku });
    if (existingSku)
        throw new AppError_1.AppError(messages_1.MESSAGES.SKU_ALREADY_EXISTS, enum_1.StatusCode.BAD_REQUEST);
    const newProductVariant = await productVariant_model_1.default.create(productVariantData);
    return newProductVariant;
};
const getAllProductVariant = async (isAdminUser = false, productId) => {
    const query = { isDeleted: false };
    if (!isAdminUser)
        query.isActive = true;
    if (productId)
        query.productId = productId;
    const allProductsVariants = await productVariant_model_1.default.find(query);
    return allProductsVariants;
};
const getProductVariantById = async (_id, isAdminUser = false) => {
    const query = { _id, isDeleted: false };
    if (!isAdminUser)
        query.isActive = true;
    const productVariantId = await productVariant_model_1.default.findOne(query);
    return productVariantId;
};
const updateProductVariant = async (_id, updateData) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    if (updateData.sku) {
        const existingSku = await productVariant_model_1.default.findOne({ sku: updateData.sku, _id: { $ne: _id } });
        if (existingSku)
            throw new AppError_1.AppError(messages_1.MESSAGES.SKU_ALREADY_EXISTS, enum_1.StatusCode.BAD_REQUEST);
    }
    const updatedProductVariant = await productVariant_model_1.default.findByIdAndUpdate(_id, updateData, { returnDocument: 'after' });
    if (!updatedProductVariant)
        throw new AppError_1.AppError(messages_1.MESSAGES.PRODUCTVARIANT_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    if (updateData.stockQuantity !== undefined && updateData.stockQuantity > 0 && updateData.isActive !== false) {
        await (0, service_helpers_1.reactivateIfRestocked)(updatedProductVariant, null);
    }
    return updatedProductVariant;
};
const deleteProductVariant = async (_id) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const deletedProductVariant = await productVariant_model_1.default.findByIdAndUpdate(_id, { isDeleted: true }, { returnDocument: 'after' });
    if (!deletedProductVariant)
        throw new AppError_1.AppError(messages_1.MESSAGES.PRODUCTVARIANT_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return deletedProductVariant;
};
const updateStatus = async (_id, isActive) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const updatedProductVariant = await productVariant_model_1.default.findByIdAndUpdate(_id, { isActive }, { returnDocument: 'after' });
    if (!updatedProductVariant)
        throw new AppError_1.AppError(messages_1.MESSAGES.PRODUCTVARIANT_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return updatedProductVariant;
};
exports.default = {
    addProductVariant,
    getAllProductVariant,
    getProductVariantById,
    updateProductVariant,
    deleteProductVariant,
    updateStatus
};
//# sourceMappingURL=productVariant.services.js.map