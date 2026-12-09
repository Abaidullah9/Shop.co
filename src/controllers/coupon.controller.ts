import { Request, Response } from "express";
import catchAsync from "../utils/helper/catchAsync";
import { CreateCouponDto } from "../utils/dtos/coupon.dto";
import couponServices from "../services/coupon.services";
import { MESSAGES } from "../utils/helper/constants/messages";
import { StatusCode } from "../utils/helper/constants/enum";

const addCoupon = catchAsync(async (req: Request, res: Response) => {
    const body: CreateCouponDto = req.body;
    const addedCoupon = await couponServices.addCoupon(body);
    res.status(StatusCode.CREATED).json({
        success: true,
        message: MESSAGES.COUPON_ADDED_SUCCESSFULLY,
        data: addedCoupon,
    });
});

const getAllCoupon = catchAsync(async (req: Request, res: Response) => {
    const allCoupons = await couponServices.getAllCoupon(Boolean(req.isAdmin));
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.ALL_COUPONS_FETCHED_SUCCESSFULLY,
        data: allCoupons,
    });
});

const getCouponById = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const couponById = await couponServices.getCouponById(_id as string, Boolean(req.isAdmin));
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.COUPON_FETCHED_SUCCESSFULLY,
        data: couponById,
    });
});

const updateCoupon = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const updatedCoupon = await couponServices.updateCoupon(_id as string, req.body);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.COUPON_UPDATED_SUCCESSFULLY,
        data: updatedCoupon,
    });
});

const deleteCoupon = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const deletedCoupon = await couponServices.deleteCoupon(_id as string);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.COUPON_DELETED_SUCCESSFULLY,
        data: deletedCoupon,
    });
});

const updateStatus = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const status = (req.body.status ?? req.body.isActive) as boolean;
    const updatedCoupon = await couponServices.updateStatus(_id as string, status);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.COUPON_STATUS_UPDATED_SUCCESSFULLY,
        data: updatedCoupon,
    });
});

const validateCoupon = catchAsync(async (req: Request, res: Response) => {
    const { couponCode, cartSubtotal, subtotal, orderAmount } = req.body;
    const amount = Number(cartSubtotal ?? subtotal ?? orderAmount ?? 0);
    const userId = req.user?._id?.toString();
    const guestUuid = req.cookies?.guestUuid as string | undefined;

    const validationResult = await couponServices.validateCoupon(
        couponCode,
        amount,
        null,
        userId,
        guestUuid
    );

    // Strip usedBy from validation response
    const safeCoupon = validationResult.coupon.toObject() as unknown as Record<string, unknown>;
    delete safeCoupon.usedBy;

    res.status(StatusCode.OK).json({
        success: true,
        message: "Coupon is valid",
        data: {
            coupon: safeCoupon,
            totalDiscount: validationResult.totalDiscount,
        },
    });
});

export default {
    addCoupon,
    getAllCoupon,
    getCouponById,
    updateCoupon,
    deleteCoupon,
    updateStatus,
    validateCoupon,
};
