import { ClientSession } from "mongoose";
import { StatusCode, CouponType } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import couponModel from "../models/coupon.model";
import { CreateCouponDto } from "../utils/dtos/coupon.dto";
import { MESSAGES } from "../utils/helper/constants/messages";
import { validateObjectId } from "../utils/helper/helper.functions";

const addCoupon = async (couponData: CreateCouponDto) => {
    if (couponData.discount <= 0) {
        throw new AppError(MESSAGES.DISCOUNT_GREATER_THAN_ZERO, StatusCode.BAD_REQUEST);
    }
    if (couponData.couponType === CouponType.PERCENTAGE && couponData.discount > 100) {
        throw new AppError(MESSAGES.PERCENTAGE_DISCOUNT_EXCEED, StatusCode.BAD_REQUEST);
    }
    if (
        couponData.startDate &&
        couponData.expiryDate &&
        new Date(couponData.startDate) >= new Date(couponData.expiryDate)
    ) {
        throw new AppError(MESSAGES.EXPIRY_DATE_AFTER_START_DATE, StatusCode.BAD_REQUEST);
    }

    return couponModel.create(couponData);
};

const getAllCoupon = async (isAdminUser = false) => {
    const query: Record<string, unknown> = {};
    if (!isAdminUser) {
        const now = new Date();
        query.isActive = true;
        query.startDate = { $lte: now };
        query.expiryDate = { $gt: now };
        // Never leak usedBy (contains guestUuids & userIds) to non-admin callers
        return couponModel.find(query).select("-usedBy -usedCount").sort({ createdAt: -1 });
    }
    return couponModel.find(query).sort({ createdAt: -1 });
};

const getCouponById = async (_id: string, isAdminUser = false) => {
    validateObjectId(_id, "coupon ID");
    const query: Record<string, unknown> = { _id };
    if (!isAdminUser) {
        const now = new Date();
        query.isActive = true;
        query.startDate = { $lte: now };
        query.expiryDate = { $gt: now };
        return couponModel.findOne(query).select("-usedBy -usedCount");
    }
    return couponModel.findOne(query);
};

const updateCoupon = async (_id: string, updateData: Partial<CreateCouponDto>) => {
    validateObjectId(_id, "coupon ID");

    const existing = await couponModel.findById(_id);
    if (!existing) throw new AppError(MESSAGES.COUPON_NOT_FOUND, StatusCode.NOT_FOUND);

    // Cross-field validation using merged values (catches partial-update bypasses)
    const nextType = updateData.couponType ?? existing.couponType;
    const nextDiscount = updateData.discount ?? existing.discount;
    const nextStart = updateData.startDate ? new Date(updateData.startDate) : existing.startDate;
    const nextExpiry = updateData.expiryDate ? new Date(updateData.expiryDate) : existing.expiryDate;

    if (nextDiscount <= 0) {
        throw new AppError(MESSAGES.DISCOUNT_GREATER_THAN_ZERO, StatusCode.BAD_REQUEST);
    }
    if (nextType === CouponType.PERCENTAGE && nextDiscount > 100) {
        throw new AppError(MESSAGES.PERCENTAGE_DISCOUNT_EXCEED, StatusCode.BAD_REQUEST);
    }
    if (nextStart && nextExpiry && nextStart >= nextExpiry) {
        throw new AppError(MESSAGES.EXPIRY_DATE_AFTER_START_DATE, StatusCode.BAD_REQUEST);
    }

    const safeUpdate = { ...updateData } as Record<string, unknown>;
    delete safeUpdate.usedBy;
    delete safeUpdate.usedCount;

    const updatedCoupon = await couponModel.findByIdAndUpdate(_id, safeUpdate, {
        returnDocument: "after",
        runValidators: true,
    });
    if (!updatedCoupon) throw new AppError(MESSAGES.COUPON_NOT_FOUND, StatusCode.NOT_FOUND);

    return updatedCoupon;
};

const deleteCoupon = async (_id: string) => {
    validateObjectId(_id, "coupon ID");
    const deletedCoupon = await couponModel.findByIdAndDelete(_id);
    if (!deletedCoupon) throw new AppError(MESSAGES.COUPON_NOT_FOUND, StatusCode.NOT_FOUND);
    return deletedCoupon;
};

const updateStatus = async (_id: string, isActive: boolean) => {
    validateObjectId(_id, "coupon ID");
    const updatedCoupon = await couponModel.findByIdAndUpdate(
        _id,
        { isActive },
        { returnDocument: "after", runValidators: true }
    );
    if (!updatedCoupon) throw new AppError(MESSAGES.COUPON_NOT_FOUND, StatusCode.NOT_FOUND);
    return updatedCoupon;
};

const validateCoupon = async (
    couponCode: string,
    cartSubtotal: number,
    session: ClientSession | null = null,
    userId?: string,
    guestUuid?: string
) => {
    if (!couponCode || typeof couponCode !== "string" || cartSubtotal === undefined) {
        throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    }

    const coupon = await couponModel.findOne({ couponCode: couponCode.trim() }).session(session);
    if (!coupon) throw new AppError(MESSAGES.INVALID_COUPON, StatusCode.BAD_REQUEST);
    if (!coupon.isActive) throw new AppError(MESSAGES.INACTIVE_COUPON, StatusCode.BAD_REQUEST);

    if (userId && coupon.usedBy?.includes(userId)) {
        throw new AppError(MESSAGES.ALREADY_USED_COUPON, StatusCode.BAD_REQUEST);
    }
    if (guestUuid && coupon.usedBy?.includes(guestUuid)) {
        throw new AppError(MESSAGES.ALREADY_USED_COUPON, StatusCode.BAD_REQUEST);
    }

    const now = new Date();
    if (now < coupon.startDate || now > coupon.expiryDate) {
        throw new AppError(MESSAGES.EXPIRED_COUPON, StatusCode.BAD_REQUEST);
    }
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
        throw new AppError(MESSAGES.COUPON_LIMIT_REACHED, StatusCode.BAD_REQUEST);
    }
    if (coupon.minAmount && cartSubtotal < coupon.minAmount) {
        throw new AppError(`Cart subtotal must be at least ${coupon.minAmount}`, StatusCode.BAD_REQUEST);
    }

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
    totalDiscount = Number(totalDiscount.toFixed(2));

    return { coupon, totalDiscount };
};

export default {
    addCoupon,
    getAllCoupon,
    getCouponById,
    updateCoupon,
    deleteCoupon,
    updateStatus,
    validateCoupon,
};
