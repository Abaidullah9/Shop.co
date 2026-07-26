"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const catchAsync_1 = __importDefault(require("../utils/helper/catchAsync"));
const category_services_1 = __importDefault(require("../services/category.services"));
const messages_1 = require("../utils/helper/constants/messages");
const enum_1 = require("../utils/helper/constants/enum");
const role_model_1 = __importDefault(require("../models/role.model"));
const addCategory = (0, catchAsync_1.default)(async (req, res) => {
    const body = req.body;
    const addedCategory = await category_services_1.default.addCategory(body);
    res.status(enum_1.StatusCode.CREATED).json({ success: true, message: messages_1.MESSAGES.CATEGORY_ADDED_SUCCESSFULLY, data: addedCategory });
});
const getAllCategory = (0, catchAsync_1.default)(async (req, res) => {
    let isAdminUser = false;
    if (req.user) {
        const role = await role_model_1.default.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin")
            isAdminUser = true;
    }
    const allCategories = await category_services_1.default.getAllCategory(isAdminUser);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ALL_CATEGORYS_FETCHED_SUCCESSFULLY, data: allCategories });
});
const getCategoryById = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    let isAdminUser = false;
    if (req.user) {
        const role = await role_model_1.default.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin")
            isAdminUser = true;
    }
    const categoryById = await category_services_1.default.getCategoryById(_id, isAdminUser);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.CATEGORY_FETCHED_SUCCESSFULLY, data: categoryById });
});
const updateCategory = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const updateData = req.body;
    const updatedCategory = await category_services_1.default.updateCategory(_id, updateData);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.CATEGORY_UPDATED_SUCCESSFULLY, data: updatedCategory });
});
const deleteCategory = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const deletedCategory = await category_services_1.default.deleteCategory(_id);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.CATEGORY_DELETED_SUCCESSFULLY, data: deletedCategory });
});
exports.default = {
    addCategory,
    getAllCategory,
    getCategoryById,
    updateCategory,
    deleteCategory
};
//# sourceMappingURL=category.controller.js.map