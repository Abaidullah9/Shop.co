"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const catchAsync_1 = __importDefault(require("../utils/helper/catchAsync"));
const action_services_1 = __importDefault(require("../services/action.services"));
const messages_1 = require("../utils/helper/constants/messages");
const enum_1 = require("../utils/helper/constants/enum");
const addAction = (0, catchAsync_1.default)(async (req, res) => {
    const body = req.body;
    const result = await action_services_1.default.addAction(body);
    res.status(enum_1.StatusCode.CREATED).json({ success: true, message: messages_1.MESSAGES.ACTION_ADDED_SUCCESSFULLY, data: result });
});
const getAllAction = (0, catchAsync_1.default)(async (req, res) => {
    const result = await action_services_1.default.getAllAction();
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ALL_ACTIONS_FETCHED_SUCCESSFULLY, data: result });
});
const getActionById = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const result = await action_services_1.default.getActionById(_id);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ACTION_FETCHED_SUCCESSFULLY, data: result });
});
const updateAction = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const updateData = req.body;
    const result = await action_services_1.default.updateAction(_id, updateData);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ACTION_UPDATED_SUCCESSFULLY, data: result });
});
const deleteAction = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const result = await action_services_1.default.deleteAction(_id);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ACTION_DELETED_SUCCESSFULLY, data: result });
});
exports.default = {
    addAction,
    getAllAction,
    getActionById,
    updateAction,
    deleteAction
};
//# sourceMappingURL=action.controller.js.map