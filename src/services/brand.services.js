"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const enum_1 = require("../utils/helper/constants/enum");
const AppError_1 = require("../utils/helper/AppError");
const brand_model_1 = __importDefault(require("../models/brand.model"));
const messages_1 = require("../utils/helper/constants/messages");
const addBrand = async (brandData) => {
    const existingBrand = await brand_model_1.default.findOne({ brandName: { $regex: new RegExp(`^${brandData.brandName}$`, 'i') } });
    if (existingBrand)
        throw new AppError_1.AppError('Brand with this name already exists', enum_1.StatusCode.BAD_REQUEST);
    const newBrand = await brand_model_1.default.create(brandData);
    return newBrand;
};
const getAllBrand = async (isAdminUser = false) => {
    const query = isAdminUser ? {} : { isActive: true };
    const allBrands = await brand_model_1.default.find(query);
    return allBrands;
};
const getBrandById = async (_id, isAdminUser = false) => {
    const query = { _id };
    if (!isAdminUser)
        query.isActive = true;
    const brandById = await brand_model_1.default.findOne(query);
    return brandById;
};
const updateBrand = async (_id, updateData) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    if (updateData.brandName) {
        const existingBrand = await brand_model_1.default.findOne({
            brandName: { $regex: new RegExp(`^${updateData.brandName}$`, 'i') },
            _id: { $ne: _id }
        });
        if (existingBrand)
            throw new AppError_1.AppError('Brand with this name already exists', enum_1.StatusCode.BAD_REQUEST);
    }
    const updatedBrand = await brand_model_1.default.findByIdAndUpdate(_id, updateData, { returnDocument: 'after' });
    if (!updatedBrand)
        throw new AppError_1.AppError(messages_1.MESSAGES.BRAND_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return updatedBrand;
};
const deleteBrand = async (_id) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const deletedBrand = await brand_model_1.default.findByIdAndDelete(_id);
    if (!deletedBrand)
        throw new AppError_1.AppError(messages_1.MESSAGES.BRAND_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return deletedBrand;
};
exports.default = {
    addBrand,
    getAllBrand,
    getBrandById,
    updateBrand,
    deleteBrand
};
//# sourceMappingURL=brand.services.js.map