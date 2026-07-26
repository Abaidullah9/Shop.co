"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const enum_1 = require("../utils/helper/constants/enum");
const AppError_1 = require("../utils/helper/AppError");
const size_model_1 = __importDefault(require("../models/size.model"));
const messages_1 = require("../utils/helper/constants/messages");
const addSize = async (sizeData) => {
    const { sizeName, displayOrder } = sizeData;
    if (!sizeName)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const size = await size_model_1.default.findOne({ sizeName });
    if (size)
        throw new AppError_1.AppError(messages_1.MESSAGES.SIZE_ALREADY_EXISTS, enum_1.StatusCode.BAD_REQUEST);
    const newSize = await size_model_1.default.create({ sizeName, displayOrder });
    return newSize;
};
const getAllSize = async (isAdminUser = false) => {
    const query = isAdminUser ? {} : { sizeStatus: true };
    const allSizes = await size_model_1.default.find(query);
    return allSizes;
};
const getSizeById = async (_id, isAdminUser = false) => {
    const query = { _id };
    if (!isAdminUser)
        query.sizeStatus = true;
    const sizeId = await size_model_1.default.findOne(query);
    return sizeId;
};
const updateSize = async (_id, updateData) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    if (!updateData || Object.keys(updateData).length === 0) {
        throw new AppError_1.AppError(messages_1.MESSAGES.SIZE_MISSING, enum_1.StatusCode.BAD_REQUEST);
    }
    const updatedSize = await size_model_1.default.findByIdAndUpdate(_id, updateData, { new: true });
    return updatedSize;
};
const deleteSize = async (_id) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const deletedSize = await size_model_1.default.findByIdAndDelete(_id);
    if (!deletedSize)
        throw new AppError_1.AppError(messages_1.MESSAGES.SIZE_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return deletedSize;
};
const updateStatus = async (_id, sizeStatus) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const updatedSize = await size_model_1.default.findByIdAndUpdate(_id, { sizeStatus }, { returnDocument: 'after' });
    if (!updatedSize)
        throw new AppError_1.AppError(messages_1.MESSAGES.SIZE_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return updatedSize;
};
exports.default = {
    addSize,
    getAllSize,
    getSizeById,
    updateSize,
    deleteSize,
    updateStatus
};
//# sourceMappingURL=size.services.js.map