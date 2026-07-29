"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const catchAsync_1 = __importDefault(require("../utils/helper/catchAsync"));
const coupon_services_1 = __importDefault(require("../services/coupon.services"));
const messages_1 = require("../utils/helper/constants/messages");
const enum_1 = require("../utils/helper/constants/enum");
const role_model_1 = __importDefault(require("../models/role.model"));
const addCoupon = (0, catchAsync_1.default)(async (req, res) => {
    const body = req.body;
    const addedCoupon = await coupon_services_1.default.addCoupon(body);
    res.status(enum_1.StatusCode.CREATED).json({ success: true, message: messages_1.MESSAGES.COUPON_ADDED_SUCCESSFULLY, data: addedCoupon });
});
const getAllCoupon = (0, catchAsync_1.default)(async (req, res) => {
    let isAdminUser = false;
    if (req.user) {
        const role = await role_model_1.default.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin")
            isAdminUser = true;
    }
    const allCoupons = await coupon_services_1.default.getAllCoupon(isAdminUser);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ALL_COUPONS_FETCHED_SUCCESSFULLY, data: allCoupons });
});
const getCouponById = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    let isAdminUser = false;
    if (req.user) {
        const role = await role_model_1.default.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin")
            isAdminUser = true;
    }
    const couponById = await coupon_services_1.default.getCouponById(_id, isAdminUser);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.COUPON_FETCHED_SUCCESSFULLY, data: couponById });
});
const updateCoupon = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const updateData = req.body;
    const updatedCoupon = await coupon_services_1.default.updateCoupon(_id, updateData);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.COUPON_UPDATED_SUCCESSFULLY, data: updatedCoupon });
});
const deleteCoupon = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const deletedCoupon = await coupon_services_1.default.deleteCoupon(_id);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.COUPON_DELETED_SUCCESSFULLY, data: deletedCoupon });
});
const updateStatus = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const { status } = req.body;
    const updatedCoupon = await coupon_services_1.default.updateStatus(_id, status);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.COUPON_STATUS_UPDATED_SUCCESSFULLY, data: updatedCoupon });
});
const validateCoupon = (0, catchAsync_1.default)(async (req, res) => {
    const { couponCode, cartSubtotal } = req.body;
    const userId = req.user?._id?.toString();
    const guestUuid = req.cookies?.guestUuid;
    const validationResult = await coupon_services_1.default.validateCoupon(couponCode, cartSubtotal, null, userId, guestUuid);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: "Coupon is valid", data: validationResult });
});
exports.default = {
    addCoupon,
    getAllCoupon,
    getCouponById,
    updateCoupon,
    deleteCoupon,
    updateStatus,
    validateCoupon
};
//# sourceMappingURL=coupon.controller.js.map