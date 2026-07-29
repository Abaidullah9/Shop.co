"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const catchAsync_1 = __importDefault(require("../utils/helper/catchAsync"));
const role_services_1 = __importDefault(require("../services/role.services"));
const messages_1 = require("../utils/helper/constants/messages");
const enum_1 = require("../utils/helper/constants/enum");
const addRole = (0, catchAsync_1.default)(async (req, res) => {
    const body = req.body;
    const role = await role_services_1.default.addRole(body);
    res.status(enum_1.StatusCode.CREATED).json({ success: true, message: messages_1.MESSAGES.ROLE_ADDED_SUCCESSFULLY, data: role });
});
const getAllRole = (0, catchAsync_1.default)(async (req, res) => {
    const allRoles = await role_services_1.default.getAllRole();
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ALL_ROLES_FETCHED_SUCCESSFULLY, data: allRoles });
});
const getRoleById = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const roleById = await role_services_1.default.getRoleById(_id);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ROLE_FETCHED_SUCCESSFULLY, data: roleById });
});
const updateRole = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const updateData = req.body;
    const updatedRole = await role_services_1.default.updateRole(_id, updateData);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ROLE_UPDATED_SUCCESSFULLY, data: updatedRole });
});
const deleteRole = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const deletedRole = await role_services_1.default.deleteRole(_id);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ROLE_DELETED_SUCCESSFULLY, data: deletedRole });
});
const updateStatus = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const { status } = req.body;
    const updatedRole = await role_services_1.default.updateStatus(_id, status);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ROLE_STATUS_UPDATED_SUCCESSFULLY, data: updatedRole });
});
exports.default = {
    addRole,
    getAllRole,
    getRoleById,
    updateRole,
    deleteRole,
    updateStatus
};
//# sourceMappingURL=role.controller.js.map