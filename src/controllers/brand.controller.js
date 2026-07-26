"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const catchAsync_1 = __importDefault(require("../utils/helper/catchAsync"));
const brand_services_1 = __importDefault(require("../services/brand.services"));
const messages_1 = require("../utils/helper/constants/messages");
const enum_1 = require("../utils/helper/constants/enum");
const role_model_1 = __importDefault(require("../models/role.model"));
const addBrand = (0, catchAsync_1.default)(async (req, res) => {
    const body = req.body;
    const result = await brand_services_1.default.addBrand(body);
    res.status(enum_1.StatusCode.CREATED).json({ success: true, message: messages_1.MESSAGES.BRAND_ADDED_SUCCESSFULLY, data: result });
});
const getAllBrand = (0, catchAsync_1.default)(async (req, res) => {
    let isAdminUser = false;
    if (req.user) {
        const role = await role_model_1.default.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin")
            isAdminUser = true;
    }
    const result = await brand_services_1.default.getAllBrand(isAdminUser);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ALL_BRANDS_FETCHED_SUCCESSFULLY, data: result });
});
const getBrandById = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    let isAdminUser = false;
    if (req.user) {
        const role = await role_model_1.default.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin")
            isAdminUser = true;
    }
    const result = await brand_services_1.default.getBrandById(_id, isAdminUser);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.BRAND_FETCHED_SUCCESSFULLY, data: result });
});
const updateBrand = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const updateData = req.body;
    const result = await brand_services_1.default.updateBrand(_id, updateData);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.BRAND_UPDATED_SUCCESSFULLY, data: result });
});
const deleteBrand = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const result = await brand_services_1.default.deleteBrand(_id);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.BRAND_DELETED_SUCCESSFULLY, data: result });
});
exports.default = {
    addBrand,
    getAllBrand,
    getBrandById,
    updateBrand,
    deleteBrand
};
//# sourceMappingURL=brand.controller.js.map