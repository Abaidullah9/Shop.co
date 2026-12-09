import { Request, Response } from "express";
import catchAsync from "../utils/helper/catchAsync";
import { CreateShippingAddressDto } from "../utils/dtos/shippingAddress.dto";
import shippingAddressServices from "../services/shippingAddress.services";
import { MESSAGES } from "../utils/helper/constants/messages";
import { StatusCode } from "../utils/helper/constants/enum";

const addShippingAddress = catchAsync(async (req: Request, res: Response) => {
    const body: CreateShippingAddressDto = {
        ...req.body,
        userId: req.user?._id?.toString() as string,
    };
    const result = await shippingAddressServices.addShippingAddress(body);
    res.status(StatusCode.CREATED).json({
        success: true,
        message: MESSAGES.SHIPPINGADDRESS_ADDED_SUCCESSFULLY,
        data: result,
    });
});

const getAllShippingAddress = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user?._id?.toString();
    const allShippingAddresses = await shippingAddressServices.getAllShippingAddress(userId);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.ALL_SHIPPINGADDRESSS_FETCHED_SUCCESSFULLY,
        data: allShippingAddresses,
    });
});

const getShippingAddressById = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const userId = req.user?._id?.toString();
    const shippingAddressById = await shippingAddressServices.getShippingAddressById(_id as string, userId);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SHIPPINGADDRESS_FETCHED_SUCCESSFULLY,
        data: shippingAddressById,
    });
});

const updateShippingAddress = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const userId = req.user?._id?.toString();
    const updatedShippingAddress = await shippingAddressServices.updateShippingAddress(
        _id as string,
        req.body,
        userId
    );
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SHIPPINGADDRESS_UPDATED_SUCCESSFULLY,
        data: updatedShippingAddress,
    });
});

const deleteShippingAddress = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const userId = req.user?._id?.toString();
    const deletedShippingAddress = await shippingAddressServices.deleteShippingAddress(_id as string, userId);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SHIPPINGADDRESS_DELETED_SUCCESSFULLY,
        data: deletedShippingAddress,
    });
});

const setDefaultAddress = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const userId = req.user?._id;
    if (!userId) {
        return res
            .status(StatusCode.UNAUTHORIZED)
            .json({ success: false, message: "Not authenticated", data: null });
    }

    const updatedAddress = await shippingAddressServices.setDefaultAddress(_id as string, String(userId));
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.DEFAULT_ADDRESS_SET_SUCCESSFULLY,
        data: updatedAddress,
    });
});

export default {
    addShippingAddress,
    getAllShippingAddress,
    getShippingAddressById,
    updateShippingAddress,
    deleteShippingAddress,
    setDefaultAddress,
};
