"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const catchAsync_1 = __importDefault(require("../utils/helper/catchAsync"));
const productVariant_services_1 = __importDefault(require("../services/productVariant.services"));
const messages_1 = require("../utils/helper/constants/messages");
const enum_1 = require("../utils/helper/constants/enum");
const role_model_1 = __importDefault(require("../models/role.model"));
const addProductVariant = (0, catchAsync_1.default)(async (req, res) => {
    const body = req.body;
    const productVariant = await productVariant_services_1.default.addProductVariant(body);
    res.status(enum_1.StatusCode.CREATED).json({ success: true, message: messages_1.MESSAGES.PRODUCTVARIANT_ADDED_SUCCESSFULLY, data: productVariant });
});
const getAllProductVariant = (0, catchAsync_1.default)(async (req, res) => {
    let isAdminUser = false;
    if (req.user) {
        const role = await role_model_1.default.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin")
            isAdminUser = true;
    }
    const productId = req.query.productId;
    const allProductVariants = await productVariant_services_1.default.getAllProductVariant(isAdminUser, productId);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ALL_PRODUCTVARIANTS_FETCHED_SUCCESSFULLY, data: allProductVariants });
});
const getProductVariantById = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    let isAdminUser = false;
    if (req.user) {
        const role = await role_model_1.default.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin")
            isAdminUser = true;
    }
    const productVariantById = await productVariant_services_1.default.getProductVariantById(_id, isAdminUser);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.PRODUCTVARIANT_FETCHED_SUCCESSFULLY, data: productVariantById });
});
const updateProductVariant = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const updateData = req.body;
    const updatedProductVariant = await productVariant_services_1.default.updateProductVariant(_id, updateData);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.PRODUCTVARIANT_UPDATED_SUCCESSFULLY, data: updatedProductVariant });
});
const deleteProductVariant = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const deletedProductVariant = await productVariant_services_1.default.deleteProductVariant(_id);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.PRODUCTVARIANT_DELETED_SUCCESSFULLY, data: deletedProductVariant });
});
const updateStatus = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const { status } = req.body;
    const updatedProductVariant = await productVariant_services_1.default.updateStatus(_id, status);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.PRODUCTVARIANT_STATUS_UPDATED_SUCCESSFULLY, data: updatedProductVariant });
});
exports.default = {
    addProductVariant,
    getAllProductVariant,
    getProductVariantById,
    updateProductVariant,
    deleteProductVariant,
    updateStatus
};
//# sourceMappingURL=productVariant.controller.js.map