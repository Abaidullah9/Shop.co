import { Request, Response } from "express";
import catchAsync from "../utils/helper/catchAsync";
import { AppError } from "../utils/helper/AppError";
import { CreateCartDto } from "../utils/dtos/dtos/cart.dto";
import cartServices from "../services/cart.services";
import { MESSAGES } from "../utils/helper/constants/messages";
import { StatusCode } from "../utils/helper/constants/enum";
import crypto from "crypto";
import productVariantModel from "../models/productVariant.model";

const addCart = catchAsync(async (req: Request, res: Response) => {
    let body: any = req.body;
    
    // Support frontend sending { variantId, quantity }
    if (req.body.variantId && req.body.quantity) {
        const variant = await productVariantModel.findById(req.body.variantId);
        if (!variant) throw new AppError("Variant not found", StatusCode.NOT_FOUND);
        body = {
            products: [{
                productId: String(variant.productId),
                productVariantStockId: req.body.variantId,
                quantityOrderedByUser: req.body.quantity
            }]
        };
    }

    // Automatically attach user ID if logged in
    if (req.user) {
        body.userId = String(req.user._id);
    } else {
        // Handle guest cart with UUID
        let guestUuid = req.cookies?.guestUuid;
        if (!guestUuid) {
            guestUuid = crypto.randomUUID();
            res.cookie("guestUuid", guestUuid, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
                maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
            });
        }
        body.uuid = guestUuid;
    }

    const result = await cartServices.addCart(body);
    res.status(StatusCode.CREATED).json({ success: true, message: MESSAGES.CART_ADDED_SUCCESSFULLY, data: result });
});

const getCart = catchAsync(async (req: Request, res: Response) => {
    let userId = req.user ? String(req.user._id) : undefined;
    let guestUuid = req.cookies?.guestUuid;

    const cart = await cartServices.getCart(userId, guestUuid);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.CART_FETCHED_SUCCESSFULLY, data: cart });
});

const deleteCart = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    let userId = req.user ? String(req.user._id) : undefined;
    let guestUuid = req.cookies?.guestUuid;
    const deletedCart = await cartServices.deleteCart(_id as string, userId, guestUuid);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.CART_DELETED_SUCCESSFULLY, data: deletedCart });
});

const updateCartItem = catchAsync(async (req: Request, res: Response) => {
    let userId = req.user ? String(req.user._id) : undefined;
    let guestUuid = req.cookies?.guestUuid;
    const { variantId, quantity } = req.body;
    
    const updatedCart = await cartServices.updateCartItemQuantity(userId, guestUuid, variantId, quantity);
    res.status(StatusCode.OK).json({ success: true, message: "Cart item updated successfully", data: updatedCart });
});

const removeCartItem = catchAsync(async (req: Request, res: Response) => {
    let userId = req.user ? String(req.user._id) : undefined;
    let guestUuid = req.cookies?.guestUuid;
    const { variantId } = req.params;

    const updatedCart = await cartServices.removeCartItem(userId, guestUuid, variantId as string);
    res.status(StatusCode.OK).json({ success: true, message: "Cart item removed successfully", data: updatedCart });
});

export default {
    addCart,
    getCart,
    deleteCart,
    updateCartItem,
    removeCartItem
}

