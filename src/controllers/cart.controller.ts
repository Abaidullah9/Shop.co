import { Request, Response } from "express";
import crypto from "crypto";
import catchAsync from "../utils/helper/catchAsync";
import cartServices from "../services/cart.services";
import { MESSAGES } from "../utils/helper/constants/messages";
import { StatusCode } from "../utils/helper/constants/enum";
import { env } from "../config/env.config";

const addCart = catchAsync(async (req: Request, res: Response) => {
    const payload: Record<string, unknown> = { ...req.body };

    if (req.user) {
        payload.userId = String(req.user._id);
    } else {
        let guestUuid = req.cookies?.guestUuid as string | undefined;
        if (!guestUuid) {
            guestUuid = crypto.randomUUID();
            res.cookie("guestUuid", guestUuid, {
                httpOnly: true,
                secure: env.NODE_ENV === "production",
                sameSite: env.NODE_ENV === "production" ? "none" : "strict",
                path: "/",
                maxAge: 7 * 24 * 60 * 60 * 1000,
            });
        }
        payload.uuid = guestUuid;
    }

    const result = await cartServices.addCart(payload);
    res.status(StatusCode.CREATED).json({
        success: true,
        message: MESSAGES.CART_ADDED_SUCCESSFULLY,
        data: result,
    });
});

const getCart = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user ? String(req.user._id) : undefined;
    const guestUuid = req.cookies?.guestUuid as string | undefined;

    const cart = await cartServices.getCart(userId, guestUuid);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.CART_FETCHED_SUCCESSFULLY,
        data: cart,
    });
});

const deleteCart = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const userId = req.user ? String(req.user._id) : undefined;
    const guestUuid = req.cookies?.guestUuid as string | undefined;
    const deletedCart = await cartServices.deleteCart(_id as string, userId, guestUuid);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.CART_DELETED_SUCCESSFULLY,
        data: deletedCart,
    });
});

const updateCartItem = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user ? String(req.user._id) : undefined;
    const guestUuid = req.cookies?.guestUuid as string | undefined;
    const { variantId, quantity } = req.body;

    const updatedCart = await cartServices.updateCartItemQuantity(userId, guestUuid, variantId, quantity);
    res.status(StatusCode.OK).json({
        success: true,
        message: "Cart item updated successfully",
        data: updatedCart,
    });
});

const removeCartItem = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user ? String(req.user._id) : undefined;
    const guestUuid = req.cookies?.guestUuid as string | undefined;
    const { variantId } = req.params;

    const updatedCart = await cartServices.removeCartItem(userId, guestUuid, variantId as string);
    res.status(StatusCode.OK).json({
        success: true,
        message: "Cart item removed successfully",
        data: updatedCart,
    });
});

export default {
    addCart,
    getCart,
    deleteCart,
    updateCartItem,
    removeCartItem,
};
