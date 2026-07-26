"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const catchAsync_1 = __importDefault(require("../utils/helper/catchAsync"));
const color_services_1 = __importDefault(require("../services/color.services"));
const messages_1 = require("../utils/helper/constants/messages");
const enum_1 = require("../utils/helper/constants/enum");
const addColor = (0, catchAsync_1.default)(async (req, res) => {
    const body = req.body;
    const addedColor = await color_services_1.default.addColor(body);
    res.status(enum_1.StatusCode.CREATED).json({ success: true, message: messages_1.MESSAGES.COLOR_ADDED_SUCCESSFULLY, data: addedColor });
});
const getAllColor = (0, catchAsync_1.default)(async (req, res) => {
    const allColors = await color_services_1.default.getAllColor();
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ALL_COLORS_FETCHED_SUCCESSFULLY, data: allColors });
});
const getColorById = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const colorById = await color_services_1.default.getColorById(_id);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.COLOR_FETCHED_SUCCESSFULLY, data: colorById });
});
const updateColor = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const updateData = req.body;
    const updatedColor = await color_services_1.default.updateColor(_id, updateData);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.COLOR_UPDATED_SUCCESSFULLY, data: updatedColor });
});
const deleteColor = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const deletedColor = await color_services_1.default.deleteColor(_id);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.COLOR_DELETED_SUCCESSFULLY, data: deletedColor });
});
exports.default = {
    addColor,
    getAllColor,
    getColorById,
    updateColor,
    deleteColor
};
//# sourceMappingURL=color.controller.js.map