import couponModel from "../models/coupon.model";
import { CreateCouponDto } from "../utils/dtos/dtos/coupon.dto";
import { MESSAGES } from "../utils/helper/constants/messages";
import { CouponType } from "../utils/helper/constants/enum";



const addCoupon = async (couponData: CreateCouponDto) => {
    if (couponData.discount <= 0) throw new Error(MESSAGES.DISCOUNT_GREATER_THAN_ZERO);
    if (couponData.couponType === CouponType.PERCENTAGE && couponData.discount > 100) throw new Error(MESSAGES.PERCENTAGE_DISCOUNT_EXCEED);
    if (new Date(couponData.startDate) >= new Date(couponData.expiryDate)) throw new Error(MESSAGES.EXPIRY_DATE_AFTER_START_DATE);

    const newCoupon = await couponModel.create(couponData);
    return newCoupon;
}

const getAllCoupon = async (isAdminUser: boolean = false) => {
    const query: any = {};
    if (!isAdminUser) {
        const now = new Date();
        query.isActive = true;
        query.startDate = { $lte: now };
        query.expiryDate = { $gt: now };
    }
    const allCoupons = await couponModel.find(query);
    return allCoupons;
}

const getCouponById = async (_id: string, isAdminUser: boolean = false) => {
    const query: any = { _id };
    if (!isAdminUser) {
        const now = new Date();
        query.isActive = true;
        query.startDate = { $lte: now };
        query.expiryDate = { $gt: now };
    }
    const couponById = await couponModel.findOne(query);
    return couponById;
}

const updateCoupon = async (_id: string, updateData: Partial<CreateCouponDto>) => {
    if (!_id) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);
    
    if (updateData.discount !== undefined && updateData.discount <= 0) throw new Error(MESSAGES.DISCOUNT_GREATER_THAN_ZERO);
    if (updateData.couponType === CouponType.PERCENTAGE && updateData.discount !== undefined && updateData.discount > 100) throw new Error(MESSAGES.PERCENTAGE_DISCOUNT_EXCEED);
    if (updateData.startDate && updateData.expiryDate) {
        if (new Date(updateData.startDate) >= new Date(updateData.expiryDate)) throw new Error(MESSAGES.EXPIRY_DATE_AFTER_START_DATE);
    }
    
    const updatedCoupon = await couponModel.findByIdAndUpdate(_id, updateData, { new: true });
    if (!updatedCoupon) throw new Error(MESSAGES.COUPON_NOT_FOUND);
    
    return updatedCoupon;
}

const deleteCoupon = async (_id: string) => {
    if (!_id) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);
    
    const deletedCoupon = await couponModel.findByIdAndDelete(_id);
    if (!deletedCoupon) throw new Error(MESSAGES.COUPON_NOT_FOUND);
    
    return deletedCoupon;
}

const updateStatus = async (_id: string, isActive: boolean) => {
    if (!_id) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);
    
    const updatedCoupon = await couponModel.findByIdAndUpdate(_id, { isActive }, { new: true });
    if (!updatedCoupon) throw new Error(MESSAGES.COUPON_NOT_FOUND);
    
    return updatedCoupon;
}

import mongoose, { ClientSession } from "mongoose";

const validateCoupon = async (couponCode: string, cartSubtotal: number, session: ClientSession | null = null, userId?: string, guestUuid?: string) => {
    if (!couponCode || cartSubtotal === undefined) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);

    const coupon = await couponModel.findOne({ couponCode }).session(session);
    if (!coupon) throw new Error(MESSAGES.INVALID_COUPON);
    if (!coupon.isActive) throw new Error(MESSAGES.INACTIVE_COUPON);
    
    // Prevent coupon re-use
    if (userId && coupon.usedBy && coupon.usedBy.includes(userId)) throw new Error(MESSAGES.ALREADY_USED_COUPON);
    if (guestUuid && coupon.usedBy && coupon.usedBy.includes(guestUuid)) throw new Error(MESSAGES.ALREADY_USED_COUPON);

    const now = new Date();
    if (now < coupon.startDate || now > coupon.expiryDate) throw new Error(MESSAGES.EXPIRED_COUPON);
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) throw new Error(MESSAGES.COUPON_LIMIT_REACHED);
    if (coupon.minAmount && cartSubtotal < coupon.minAmount) throw new Error(`Cart subtotal must be at least ${coupon.minAmount}`);

    let totalDiscount = 0;
    if (coupon.couponType === CouponType.FIXED) {
        totalDiscount = coupon.discount;
    } else if (coupon.couponType === CouponType.PERCENTAGE) {
        totalDiscount = cartSubtotal * (coupon.discount / 100);
        if (coupon.maxDiscount && totalDiscount > coupon.maxDiscount) {
            totalDiscount = coupon.maxDiscount;
        }
    }

    if (totalDiscount > cartSubtotal) totalDiscount = cartSubtotal;

    return { coupon, totalDiscount };
}

export default {
    addCoupon,
    getAllCoupon,
    getCouponById,
    updateCoupon,
    deleteCoupon,
    updateStatus,
    validateCoupon
}

