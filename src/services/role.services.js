"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const enum_1 = require("../utils/helper/constants/enum");
const AppError_1 = require("../utils/helper/AppError");
const role_model_1 = __importDefault(require("../models/role.model"));
const messages_1 = require("../utils/helper/constants/messages");
const addRole = async (roleData) => {
    const role = await role_model_1.default.create(roleData);
    return role;
};
const getAllRole = async () => {
    const allRoles = await role_model_1.default.find();
    return allRoles;
};
const getRoleById = async (_id) => {
    const roleId = await role_model_1.default.findById(_id);
    return roleId;
};
const updateRole = async (_id, updateData) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const updatedRole = await role_model_1.default.findByIdAndUpdate(_id, updateData, { returnDocument: 'after' });
    if (!updatedRole)
        throw new AppError_1.AppError(messages_1.MESSAGES.ROLE_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return updatedRole;
};
const deleteRole = async (_id) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const deletedRole = await role_model_1.default.findByIdAndDelete(_id);
    if (!deletedRole)
        throw new AppError_1.AppError(messages_1.MESSAGES.ROLE_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return deletedRole;
};
const updateStatus = async (_id, roleStatus) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const updatedRole = await role_model_1.default.findByIdAndUpdate(_id, { roleStatus }, { returnDocument: 'after' });
    if (!updatedRole)
        throw new AppError_1.AppError(messages_1.MESSAGES.ROLE_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return updatedRole;
};
exports.default = {
    addRole,
    getAllRole,
    getRoleById,
    updateRole,
    deleteRole,
    updateStatus
};
//# sourceMappingURL=role.services.js.map