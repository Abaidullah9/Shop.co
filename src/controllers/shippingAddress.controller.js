"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const catchAsync_1 = __importDefault(require("../utils/helper/catchAsync"));
const shippingAddress_services_1 = __importDefault(require("../services/shippingAddress.services"));
const messages_1 = require("../utils/helper/constants/messages");
const enum_1 = require("../utils/helper/constants/enum");
const addShippingAddress = (0, catchAsync_1.default)(async (req, res) => {
    const body = req.body;
    body.userId = req.user?._id?.toString();
    const result = await shippingAddress_services_1.default.addShippingAddress(body);
    res.status(enum_1.StatusCode.CREATED).json({ success: true, message: messages_1.MESSAGES.SHIPPINGADDRESS_ADDED_SUCCESSFULLY, data: result });
});
const getAllShippingAddress = (0, catchAsync_1.default)(async (req, res) => {
    const userId = req.user?._id?.toString();
    const allShippingAddresses = await shippingAddress_services_1.default.getAllShippingAddress(userId);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ALL_SHIPPINGADDRESSS_FETCHED_SUCCESSFULLY, data: allShippingAddresses });
});
const getShippingAddressById = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const userId = req.user?._id?.toString();
    const shippingAddressById = await shippingAddress_services_1.default.getShippingAddressById(_id, userId);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.SHIPPINGADDRESS_FETCHED_SUCCESSFULLY, data: shippingAddressById });
});
const updateShippingAddress = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const updateData = req.body;
    const userId = req.user?._id?.toString();
    const updatedShippingAddress = await shippingAddress_services_1.default.updateShippingAddress(_id, updateData, userId);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.SHIPPINGADDRESS_UPDATED_SUCCESSFULLY, data: updatedShippingAddress });
});
const deleteShippingAddress = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const userId = req.user?._id?.toString();
    const deletedShippingAddress = await shippingAddress_services_1.default.deleteShippingAddress(_id, userId);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.SHIPPINGADDRESS_DELETED_SUCCESSFULLY, data: deletedShippingAddress });
});
const setDefaultAddress = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const userId = req.user?._id;
    if (!userId)
        return res.status(enum_1.StatusCode.UNAUTHORIZED).json({ success: false, message: "Not authenticated" });
    const updatedAddress = await shippingAddress_services_1.default.setDefaultAddress(_id, String(userId));
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.DEFAULT_ADDRESS_SET_SUCCESSFULLY, data: updatedAddress });
});
exports.default = {
    addShippingAddress,
    getAllShippingAddress,
    getShippingAddressById,
    updateShippingAddress,
    deleteShippingAddress,
    setDefaultAddress
};
//# sourceMappingURL=shippingAddress.controller.js.map