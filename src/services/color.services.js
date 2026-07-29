"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const enum_1 = require("../utils/helper/constants/enum");
const AppError_1 = require("../utils/helper/AppError");
const color_model_1 = __importDefault(require("../models/color.model"));
const messages_1 = require("../utils/helper/constants/messages");
const addColor = async (colorData) => {
    const existingColor = await color_model_1.default.findOne({ productColorName: { $regex: new RegExp(`^${colorData.productColorName}$`, 'i') } });
    if (existingColor)
        throw new AppError_1.AppError('Color with this name already exists', enum_1.StatusCode.BAD_REQUEST);
    const newColor = await color_model_1.default.create(colorData);
    return newColor;
};
const getAllColor = async () => {
    const allColors = await color_model_1.default.find();
    return allColors;
};
const getColorById = async (_id) => {
    const colorById = await color_model_1.default.findById(_id);
    return colorById;
};
const updateColor = async (_id, updateData) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    if (updateData.productColorName) {
        const existingColor = await color_model_1.default.findOne({
            productColorName: { $regex: new RegExp(`^${updateData.productColorName}$`, 'i') },
            _id: { $ne: _id }
        });
        if (existingColor)
            throw new AppError_1.AppError('Color with this name already exists', enum_1.StatusCode.BAD_REQUEST);
    }
    const updatedColor = await color_model_1.default.findByIdAndUpdate(_id, updateData, { returnDocument: 'after' });
    if (!updatedColor)
        throw new AppError_1.AppError(messages_1.MESSAGES.COLOR_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return updatedColor;
};
const deleteColor = async (_id) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const deletedColor = await color_model_1.default.findByIdAndDelete(_id);
    if (!deletedColor)
        throw new AppError_1.AppError(messages_1.MESSAGES.COLOR_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return deletedColor;
};
exports.default = {
    addColor,
    getAllColor,
    getColorById,
    updateColor,
    deleteColor
};
//# sourceMappingURL=color.services.js.map