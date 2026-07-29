"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const catchAsync_1 = __importDefault(require("../utils/helper/catchAsync"));
const sale_services_1 = __importDefault(require("../services/sale.services"));
const messages_1 = require("../utils/helper/constants/messages");
const enum_1 = require("../utils/helper/constants/enum");
const role_model_1 = __importDefault(require("../models/role.model"));
const addSale = (0, catchAsync_1.default)(async (req, res) => {
    const body = req.body;
    const saleData = await sale_services_1.default.addSale(body);
    res.status(enum_1.StatusCode.CREATED).json({ success: true, message: messages_1.MESSAGES.SALE_ADDED_SUCCESSFULLY, data: saleData });
});
const getAllSale = (0, catchAsync_1.default)(async (req, res) => {
    let isAdminUser = false;
    if (req.user) {
        const role = await role_model_1.default.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin")
            isAdminUser = true;
    }
    const allSales = await sale_services_1.default.getAllSale(isAdminUser);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ALL_SALES_FETCHED_SUCCESSFULLY, data: allSales });
});
const getSaleById = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    let isAdminUser = false;
    if (req.user) {
        const role = await role_model_1.default.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin")
            isAdminUser = true;
    }
    const saleById = await sale_services_1.default.getSaleById(_id, isAdminUser);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.SALE_FETCHED_SUCCESSFULLY, data: saleById });
});
const updateSale = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const updateData = req.body;
    const updatedSale = await sale_services_1.default.updateSale(_id, updateData);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.SALE_UPDATED_SUCCESSFULLY, data: updatedSale });
});
const deleteSale = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const deletedSale = await sale_services_1.default.deleteSale(_id);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.SALE_DELETED_SUCCESSFULLY, data: deletedSale });
});
const updateStatus = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const { status } = req.body;
    const updatedSale = await sale_services_1.default.updateStatus(_id, status);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.SALE_STATUS_UPDATED_SUCCESSFULLY, data: updatedSale });
});
exports.default = {
    addSale,
    getAllSale,
    getSaleById,
    updateSale,
    deleteSale,
    updateStatus
};
//# sourceMappingURL=sale.controller.js.map