"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const enum_1 = require("../utils/helper/constants/enum");
const AppError_1 = require("../utils/helper/AppError");
const sale_model_1 = __importDefault(require("../models/sale.model"));
const messages_1 = require("../utils/helper/constants/messages");
const enum_2 = require("../utils/helper/constants/enum");
const addSale = async (saleData) => {
    if (saleData.discountValue <= 0)
        throw new AppError_1.AppError(messages_1.MESSAGES.DISCOUNT_GREATER_THAN_ZERO, enum_1.StatusCode.BAD_REQUEST);
    if (saleData.discountType === enum_2.DiscountType.PERCENTAGE && saleData.discountValue > 100)
        throw new AppError_1.AppError(messages_1.MESSAGES.PERCENTAGE_DISCOUNT_EXCEED, enum_1.StatusCode.BAD_REQUEST);
    if (new Date(saleData.startDate) >= new Date(saleData.endDate))
        throw new AppError_1.AppError(messages_1.MESSAGES.END_DATE_AFTER_START_DATE, enum_1.StatusCode.BAD_REQUEST);
    const sale = await sale_model_1.default.create(saleData);
    return sale;
};
const getAllSale = async (isAdminUser = false) => {
    const query = {};
    if (!isAdminUser) {
        const now = new Date();
        query.isActive = true;
        query.startDate = { $lte: now };
        query.endDate = { $gt: now };
    }
    const allSales = await sale_model_1.default.find(query);
    return allSales;
};
const getSaleById = async (_id, isAdminUser = false) => {
    const query = { _id };
    if (!isAdminUser) {
        const now = new Date();
        query.isActive = true;
        query.startDate = { $lte: now };
        query.endDate = { $gt: now };
    }
    const saleId = await sale_model_1.default.findOne(query);
    return saleId;
};
const updateSale = async (_id, updateData) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    if (updateData.discountValue !== undefined && updateData.discountValue <= 0)
        throw new AppError_1.AppError(messages_1.MESSAGES.DISCOUNT_GREATER_THAN_ZERO, enum_1.StatusCode.BAD_REQUEST);
    if (updateData.discountType === enum_2.DiscountType.PERCENTAGE && updateData.discountValue !== undefined && updateData.discountValue > 100)
        throw new AppError_1.AppError(messages_1.MESSAGES.PERCENTAGE_DISCOUNT_EXCEED, enum_1.StatusCode.BAD_REQUEST);
    if (updateData.startDate && updateData.endDate) {
        if (new Date(updateData.startDate) >= new Date(updateData.endDate))
            throw new AppError_1.AppError(messages_1.MESSAGES.END_DATE_AFTER_START_DATE, enum_1.StatusCode.BAD_REQUEST);
    }
    const updatedSale = await sale_model_1.default.findByIdAndUpdate(_id, updateData, { returnDocument: 'after' });
    if (!updatedSale)
        throw new AppError_1.AppError(messages_1.MESSAGES.SALE_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return updatedSale;
};
const deleteSale = async (_id) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const saleId = await sale_model_1.default.findByIdAndDelete(_id);
    if (!saleId)
        throw new AppError_1.AppError(messages_1.MESSAGES.SALE_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return saleId;
};
const updateStatus = async (_id, isActive) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const updatedSale = await sale_model_1.default.findByIdAndUpdate(_id, { isActive }, { returnDocument: 'after' });
    if (!updatedSale)
        throw new AppError_1.AppError(messages_1.MESSAGES.SALE_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return updatedSale;
};
exports.default = {
    addSale,
    getAllSale,
    getSaleById,
    updateSale,
    deleteSale,
    updateStatus
};
//# sourceMappingURL=sale.services.js.map