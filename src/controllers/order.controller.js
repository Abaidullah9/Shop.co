"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const catchAsync_1 = __importDefault(require("../utils/helper/catchAsync"));
const order_services_1 = __importDefault(require("../services/order.services"));
const messages_1 = require("../utils/helper/constants/messages");
const enum_1 = require("../utils/helper/constants/enum");
const AppError_1 = require("../utils/helper/AppError");
const role_model_1 = __importDefault(require("../models/role.model"));
const addOrder = (0, catchAsync_1.default)(async (req, res) => {
    const orderData = req.body;
    const userId = req.user?._id;
    const uuid = req.cookies?.guestUuid;
    const addedOrder = await order_services_1.default.addOrder(userId?.toString(), uuid, orderData);
    res.status(enum_1.StatusCode.CREATED).json({ success: true, message: messages_1.MESSAGES.ORDER_ADDED_SUCCESSFULLY, data: addedOrder });
});
const getAllOrder = (0, catchAsync_1.default)(async (req, res) => {
    const allOrders = await order_services_1.default.getAllOrder(req.query);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ALL_ORDERS_FETCHED_SUCCESSFULLY, data: allOrders });
});
const getOrderById = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const userId = req.user?._id?.toString();
    const uuid = req.cookies?.guestUuid;
    let isAdminUser = false;
    if (req.user) {
        const role = await role_model_1.default.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin") {
            isAdminUser = true;
        }
    }
    const orderById = await order_services_1.default.getOrderById(_id, isAdminUser, userId, uuid);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ORDER_FETCHED_SUCCESSFULLY, data: orderById });
});
const bulkUpdateStatus = (0, catchAsync_1.default)(async (req, res) => {
    const { orderIds, toStatus } = req.body;
    if (!orderIds || !Array.isArray(orderIds) || !toStatus) {
        return res.status(enum_1.StatusCode.BAD_REQUEST).json({ success: false, message: "orderIds array and toStatus are required" });
    }
    const result = await order_services_1.default.bulkUpdateStatus(orderIds, toStatus);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: `Successfully updated ${result.modifiedCount} orders`, data: result });
});
const getMyOrders = (0, catchAsync_1.default)(async (req, res) => {
    const userId = req.user?._id;
    if (!userId)
        return res.status(enum_1.StatusCode.UNAUTHORIZED).json({ success: false, message: "Not authenticated" });
    const orders = await order_services_1.default.getMyOrders(userId.toString());
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ALL_ORDERS_FETCHED_SUCCESSFULLY, data: orders });
});
const updateOrder = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const updateData = req.body;
    const updatedOrder = await order_services_1.default.updateOrder(_id, updateData);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ORDER_UPDATED_SUCCESSFULLY, data: updatedOrder });
});
const deleteOrder = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const deletedOrder = await order_services_1.default.deleteOrder(_id);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ORDER_DELETED_SUCCESSFULLY, data: deletedOrder });
});
const softDeleteOrder = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    if (!req.user)
        throw new AppError_1.AppError("Unauthorized", enum_1.StatusCode.UNAUTHORIZED);
    const result = await order_services_1.default.softDeleteOrderByUser(_id, req.user._id.toString());
    res.status(enum_1.StatusCode.OK).json({ success: true, message: "Order removed from history successfully", data: result });
});
const cancelOrder = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const { abandon } = req.query;
    const userId = req.user?._id?.toString();
    const uuid = req.cookies?.guestUuid;
    let isAdminUser = false;
    if (req.user) {
        const role = await role_model_1.default.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin") {
            isAdminUser = true;
        }
    }
    const cancelledOrder = await order_services_1.default.cancelOrder(_id, isAdminUser, userId, uuid, abandon === 'true');
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ORDER_CANCELLED_SUCCESSFULLY, data: cancelledOrder });
});
const updateStatus = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const { orderStatus } = req.body;
    const updatedOrder = await order_services_1.default.updateStatus(_id, orderStatus);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ORDER_STATUS_UPDATED_SUCCESSFULLY, data: updatedOrder });
});
exports.default = {
    addOrder,
    getAllOrder,
    getOrderById,
    getMyOrders,
    updateOrder,
    deleteOrder,
    cancelOrder,
    softDeleteOrder,
    updateStatus,
    bulkUpdateStatus
};
//# sourceMappingURL=order.controller.js.map