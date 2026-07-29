"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const enum_1 = require("../utils/helper/constants/enum");
const AppError_1 = require("../utils/helper/AppError");
const coupon_model_1 = __importDefault(require("../models/coupon.model"));
const messages_1 = require("../utils/helper/constants/messages");
const enum_2 = require("../utils/helper/constants/enum");
const addCoupon = async (couponData) => {
    if (couponData.discount <= 0)
        throw new AppError_1.AppError(messages_1.MESSAGES.DISCOUNT_GREATER_THAN_ZERO, enum_1.StatusCode.BAD_REQUEST);
    if (couponData.couponType === enum_2.CouponType.PERCENTAGE && couponData.discount > 100)
        throw new AppError_1.AppError(messages_1.MESSAGES.PERCENTAGE_DISCOUNT_EXCEED, enum_1.StatusCode.BAD_REQUEST);
    if (new Date(couponData.startDate) >= new Date(couponData.expiryDate))
        throw new AppError_1.AppError(messages_1.MESSAGES.EXPIRY_DATE_AFTER_START_DATE, enum_1.StatusCode.BAD_REQUEST);
    const newCoupon = await coupon_model_1.default.create(couponData);
    return newCoupon;
};
const getAllCoupon = async (isAdminUser = false) => {
    const query = {};
    if (!isAdminUser) {
        const now = new Date();
        query.isActive = true;
        query.startDate = { $lte: now };
        query.expiryDate = { $gt: now };
    }
    const allCoupons = await coupon_model_1.default.find(query);
    return allCoupons;
};
const getCouponById = async (_id, isAdminUser = false) => {
    const query = { _id };
    if (!isAdminUser) {
        const now = new Date();
        query.isActive = true;
        query.startDate = { $lte: now };
        query.expiryDate = { $gt: now };
    }
    const couponById = await coupon_model_1.default.findOne(query);
    return couponById;
};
const updateCoupon = async (_id, updateData) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    if (updateData.discount !== undefined && updateData.discount <= 0)
        throw new AppError_1.AppError(messages_1.MESSAGES.DISCOUNT_GREATER_THAN_ZERO, enum_1.StatusCode.BAD_REQUEST);
    if (updateData.couponType === enum_2.CouponType.PERCENTAGE && updateData.discount !== undefined && updateData.discount > 100)
        throw new AppError_1.AppError(messages_1.MESSAGES.PERCENTAGE_DISCOUNT_EXCEED, enum_1.StatusCode.BAD_REQUEST);
    if (updateData.startDate && updateData.expiryDate) {
        if (new Date(updateData.startDate) >= new Date(updateData.expiryDate))
            throw new AppError_1.AppError(messages_1.MESSAGES.EXPIRY_DATE_AFTER_START_DATE, enum_1.StatusCode.BAD_REQUEST);
    }
    const updatedCoupon = await coupon_model_1.default.findByIdAndUpdate(_id, updateData, { returnDocument: 'after' });
    if (!updatedCoupon)
        throw new AppError_1.AppError(messages_1.MESSAGES.COUPON_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return updatedCoupon;
};
const deleteCoupon = async (_id) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const deletedCoupon = await coupon_model_1.default.findByIdAndDelete(_id);
    if (!deletedCoupon)
        throw new AppError_1.AppError(messages_1.MESSAGES.COUPON_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return deletedCoupon;
};
const updateStatus = async (_id, isActive) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const updatedCoupon = await coupon_model_1.default.findByIdAndUpdate(_id, { isActive }, { returnDocument: 'after' });
    if (!updatedCoupon)
        throw new AppError_1.AppError(messages_1.MESSAGES.COUPON_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return updatedCoupon;
};
const validateCoupon = async (couponCode, cartSubtotal, session = null, userId, guestUuid) => {
    if (!couponCode || cartSubtotal === undefined)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const coupon = await coupon_model_1.default.findOne({ couponCode }).session(session);
    if (!coupon)
        throw new AppError_1.AppError(messages_1.MESSAGES.INVALID_COUPON, enum_1.StatusCode.BAD_REQUEST);
    if (!coupon.isActive)
        throw new AppError_1.AppError(messages_1.MESSAGES.INACTIVE_COUPON, enum_1.StatusCode.BAD_REQUEST);
    // Prevent coupon re-use
    if (userId && coupon.usedBy && coupon.usedBy.includes(userId))
        throw new AppError_1.AppError(messages_1.MESSAGES.ALREADY_USED_COUPON, enum_1.StatusCode.BAD_REQUEST);
    if (guestUuid && coupon.usedBy && coupon.usedBy.includes(guestUuid))
        throw new AppError_1.AppError(messages_1.MESSAGES.ALREADY_USED_COUPON, enum_1.StatusCode.BAD_REQUEST);
    const now = new Date();
    if (now < coupon.startDate || now > coupon.expiryDate)
        throw new AppError_1.AppError(messages_1.MESSAGES.EXPIRED_COUPON, enum_1.StatusCode.BAD_REQUEST);
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit)
        throw new AppError_1.AppError(messages_1.MESSAGES.COUPON_LIMIT_REACHED, enum_1.StatusCode.BAD_REQUEST);
    if (coupon.minAmount && cartSubtotal < coupon.minAmount)
        throw new AppError_1.AppError(`Cart subtotal must be at least ${coupon.minAmount}`, enum_1.StatusCode.BAD_REQUEST);
    let totalDiscount = 0;
    if (coupon.couponType === enum_2.CouponType.FIXED) {
        totalDiscount = coupon.discount;
    }
    else if (coupon.couponType === enum_2.CouponType.PERCENTAGE) {
        totalDiscount = cartSubtotal * (coupon.discount / 100);
        if (coupon.maxDiscount && totalDiscount > coupon.maxDiscount) {
            totalDiscount = coupon.maxDiscount;
        }
    }
    if (totalDiscount > cartSubtotal)
        totalDiscount = cartSubtotal;
    return { coupon, totalDiscount };
};
exports.default = {
    addCoupon,
    getAllCoupon,
    getCouponById,
    updateCoupon,
    deleteCoupon,
    updateStatus,
    validateCoupon
};
//# sourceMappingURL=coupon.services.js.map