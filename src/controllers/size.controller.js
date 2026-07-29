"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const catchAsync_1 = __importDefault(require("../utils/helper/catchAsync"));
const size_services_1 = __importDefault(require("../services/size.services"));
const messages_1 = require("../utils/helper/constants/messages");
const enum_1 = require("../utils/helper/constants/enum");
const role_model_1 = __importDefault(require("../models/role.model"));
const addSize = (0, catchAsync_1.default)(async (req, res) => {
    const body = req.body;
    const result = await size_services_1.default.addSize(body);
    res.status(enum_1.StatusCode.CREATED).json({ success: true, message: messages_1.MESSAGES.SIZE_ADDED_SUCCESSFULLY, data: result });
});
const getAllSize = (0, catchAsync_1.default)(async (req, res) => {
    let isAdminUser = false;
    if (req.user) {
        const role = await role_model_1.default.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin")
            isAdminUser = true;
    }
    const allSizes = await size_services_1.default.getAllSize(isAdminUser);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ALL_SIZES_FETCHED_SUCCESSFULLY, data: allSizes });
});
const getSizeById = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    let isAdminUser = false;
    if (req.user) {
        const role = await role_model_1.default.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin")
            isAdminUser = true;
    }
    const sizeById = await size_services_1.default.getSizeById(_id, isAdminUser);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.SIZE_FETCHED_SUCCESSFULLY, data: sizeById });
});
const updateSize = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const updateData = req.body;
    const updatedSize = await size_services_1.default.updateSize(_id, updateData);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.SIZE_UPDATED_SUCCESSFULLY, data: updatedSize });
});
const deleteSize = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const deletedSize = await size_services_1.default.deleteSize(_id);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.SIZE_DELETED_SUCCESSFULLY, data: deletedSize });
});
const updateStatus = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const { status } = req.body;
    const updatedSize = await size_services_1.default.updateStatus(_id, status);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.SIZE_STATUS_UPDATED_SUCCESSFULLY, data: updatedSize });
});
exports.default = {
    addSize,
    getAllSize,
    getSizeById,
    updateSize,
    deleteSize,
    updateStatus
};
//# sourceMappingURL=size.controller.js.map