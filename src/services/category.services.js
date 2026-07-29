"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const enum_1 = require("../utils/helper/constants/enum");
const AppError_1 = require("../utils/helper/AppError");
const category_model_1 = __importDefault(require("../models/category.model"));
const messages_1 = require("../utils/helper/constants/messages");
const addCategory = async (categoryData) => {
    const existingCategory = await category_model_1.default.findOne({ categoryName: { $regex: new RegExp(`^${categoryData.categoryName}$`, 'i') } });
    if (existingCategory)
        throw new AppError_1.AppError('Category with this name already exists', enum_1.StatusCode.BAD_REQUEST);
    const newCategory = await category_model_1.default.create(categoryData);
    return newCategory;
};
const getAllCategory = async (isAdminUser = false) => {
    const query = isAdminUser ? {} : { isActive: true };
    const allCategories = await category_model_1.default.find(query);
    return allCategories;
};
const getCategoryById = async (_id, isAdminUser = false) => {
    const query = { _id };
    if (!isAdminUser)
        query.isActive = true;
    const categoryById = await category_model_1.default.findOne(query);
    return categoryById;
};
const updateCategory = async (_id, updateData) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    if (updateData.categoryName) {
        const existingCategory = await category_model_1.default.findOne({
            categoryName: { $regex: new RegExp(`^${updateData.categoryName}$`, 'i') },
            _id: { $ne: _id }
        });
        if (existingCategory)
            throw new AppError_1.AppError('Category with this name already exists', enum_1.StatusCode.BAD_REQUEST);
    }
    const updatedCategory = await category_model_1.default.findByIdAndUpdate(_id, updateData, { returnDocument: 'after' });
    if (!updatedCategory)
        throw new AppError_1.AppError(messages_1.MESSAGES.CATEGORY_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return updatedCategory;
};
const deleteCategory = async (_id) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const deletedCategory = await category_model_1.default.findByIdAndDelete(_id);
    if (!deletedCategory)
        throw new AppError_1.AppError(messages_1.MESSAGES.CATEGORY_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return deletedCategory;
};
exports.default = {
    addCategory,
    getAllCategory,
    getCategoryById,
    updateCategory,
    deleteCategory
};
//# sourceMappingURL=category.services.js.map