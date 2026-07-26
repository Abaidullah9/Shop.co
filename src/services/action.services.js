"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const enum_1 = require("../utils/helper/constants/enum");
const AppError_1 = require("../utils/helper/AppError");
const action_model_1 = __importDefault(require("../models/action.model"));
const messages_1 = require("../utils/helper/constants/messages");
const addAction = async (actionData) => {
    const newAction = await action_model_1.default.create(actionData);
    return newAction;
};
const getAllAction = async () => {
    const allActions = await action_model_1.default.find();
    return allActions;
};
const getActionById = async (_id) => {
    const actionById = await action_model_1.default.findById(_id);
    return actionById;
};
const updateAction = async (_id, updateData) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const updatedAction = await action_model_1.default.findByIdAndUpdate(_id, updateData, { returnDocument: 'after' });
    if (!updatedAction)
        throw new AppError_1.AppError(messages_1.MESSAGES.ACTION_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return updatedAction;
};
const deleteAction = async (_id) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const deletedAction = await action_model_1.default.findByIdAndDelete(_id);
    if (!deletedAction)
        throw new AppError_1.AppError(messages_1.MESSAGES.ACTION_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return deletedAction;
};
exports.default = {
    addAction,
    getAllAction,
    getActionById,
    updateAction,
    deleteAction
};
//# sourceMappingURL=action.services.js.map