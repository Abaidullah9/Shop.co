"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const enum_1 = require("../utils/helper/constants/enum");
const AppError_1 = require("../utils/helper/AppError");
const shippingAddress_model_1 = __importDefault(require("../models/shippingAddress.model"));
const messages_1 = require("../utils/helper/constants/messages");
const addShippingAddress = async (shippingAddressData) => {
    if (shippingAddressData.isDefault === true && shippingAddressData.userId) {
        await shippingAddress_model_1.default.updateMany({ userId: shippingAddressData.userId }, { isDefault: false });
    }
    const shippingAddress = await shippingAddress_model_1.default.create(shippingAddressData);
    return shippingAddress;
};
const getAllShippingAddress = async (userId) => {
    const query = userId ? { userId } : {};
    const allShippingAddresses = await shippingAddress_model_1.default.find(query);
    return allShippingAddresses;
};
const getShippingAddressById = async (_id, userId) => {
    const address = await shippingAddress_model_1.default.findById(_id);
    if (!address)
        return null;
    if (userId && address.userId?.toString() !== userId)
        throw new AppError_1.AppError(messages_1.MESSAGES.SHIPPINGADDRESS_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return address;
};
const updateShippingAddress = async (_id, updateData, userId) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const address = await shippingAddress_model_1.default.findById(_id);
    if (!address)
        throw new AppError_1.AppError(messages_1.MESSAGES.SHIPPINGADDRESS_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    if (userId && address.userId?.toString() !== userId)
        throw new AppError_1.AppError(messages_1.MESSAGES.SHIPPINGADDRESS_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    if (updateData.isDefault === true) {
        await shippingAddress_model_1.default.updateMany({ userId: address.userId }, { isDefault: false });
    }
    const updatedShippingAddress = await shippingAddress_model_1.default.findByIdAndUpdate(_id, updateData, { returnDocument: 'after' });
    return updatedShippingAddress;
};
const deleteShippingAddress = async (_id, userId) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const address = await shippingAddress_model_1.default.findById(_id);
    if (!address)
        throw new AppError_1.AppError(messages_1.MESSAGES.SHIPPINGADDRESS_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    if (userId && address.userId?.toString() !== userId)
        throw new AppError_1.AppError(messages_1.MESSAGES.SHIPPINGADDRESS_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    const deletedAddress = await shippingAddress_model_1.default.findByIdAndDelete(_id);
    return deletedAddress;
};
const setDefaultAddress = async (_id, userId) => {
    if (!_id || !userId)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    await shippingAddress_model_1.default.updateMany({ userId }, { isDefault: false });
    const updatedAddress = await shippingAddress_model_1.default.findByIdAndUpdate(_id, { isDefault: true }, { returnDocument: 'after' });
    if (!updatedAddress)
        throw new AppError_1.AppError(messages_1.MESSAGES.SHIPPINGADDRESS_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return updatedAddress;
};
exports.default = {
    addShippingAddress,
    getAllShippingAddress,
    getShippingAddressById,
    updateShippingAddress,
    deleteShippingAddress,
    setDefaultAddress
};
//# sourceMappingURL=shippingAddress.services.js.map