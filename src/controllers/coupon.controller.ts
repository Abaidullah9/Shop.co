import { Request, Response } from "express";
import catchAsync from "../utils/helper/catchAsync";
import { CreateCouponDto } from "../utils/dtos/dtos/coupon.dto";
import couponServices from "../services/coupon.services";
import { MESSAGES } from "../utils/helper/constants/messages";
import { StatusCode } from "../utils/helper/constants/enum";
import roleModel from "../models/role.model";

const addCoupon = catchAsync(async (req: Request, res: Response) => {
    const body: CreateCouponDto = req.body;
    const addedCoupon = await couponServices.addCoupon(body);
    res.status(StatusCode.CREATED).json({ success: true, message: MESSAGES.COUPON_ADDED_SUCCESSFULLY, data: addedCoupon });
});

const getAllCoupon = catchAsync(async (req: Request, res: Response) => {
    let isAdminUser = false;
    if (req.user) {
        const role = await roleModel.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin") isAdminUser = true;
    }
    const allCoupons = await couponServices.getAllCoupon(isAdminUser);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ALL_COUPONS_FETCHED_SUCCESSFULLY, data: allCoupons });
});

const getCouponById = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    let isAdminUser = false;
    if (req.user) {
        const role = await roleModel.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin") isAdminUser = true;
    }
    const couponById = await couponServices.getCouponById(_id as string, isAdminUser);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.COUPON_FETCHED_SUCCESSFULLY, data: couponById });
});

const updateCoupon = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const updateData = req.body;
    const updatedCoupon = await couponServices.updateCoupon(_id as string, updateData);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.COUPON_UPDATED_SUCCESSFULLY, data: updatedCoupon });
});

const deleteCoupon = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const deletedCoupon = await couponServices.deleteCoupon(_id as string);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.COUPON_DELETED_SUCCESSFULLY, data: deletedCoupon });
});

const updateStatus = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const { status } = req.body;
    const updatedCoupon = await couponServices.updateStatus(_id as string, status);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.COUPON_STATUS_UPDATED_SUCCESSFULLY, data: updatedCoupon });
});

const validateCoupon = catchAsync(async (req: Request, res: Response) => {
    const { couponCode, cartSubtotal } = req.body;
    const userId = req.user?._id?.toString();
    const guestUuid = req.cookies?.guestUuid;
    
    const validationResult = await couponServices.validateCoupon(
        couponCode, 
        cartSubtotal, 
        null, 
        userId, 
        guestUuid
    );
    res.status(StatusCode.OK).json({ success: true, message: "Coupon is valid", data: validationResult });
});

export default {
    addCoupon,
    getAllCoupon,
    getCouponById,
    updateCoupon,
    deleteCoupon,
    updateStatus,
    validateCoupon
}

