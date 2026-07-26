"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const catchAsync_1 = __importDefault(require("../utils/helper/catchAsync"));
const AppError_1 = require("../utils/helper/AppError");
const cart_services_1 = __importDefault(require("../services/cart.services"));
const messages_1 = require("../utils/helper/constants/messages");
const enum_1 = require("../utils/helper/constants/enum");
const crypto_1 = __importDefault(require("crypto"));
const productVariant_model_1 = __importDefault(require("../models/productVariant.model"));
const addCart = (0, catchAsync_1.default)(async (req, res) => {
    let body = req.body;
    // Support frontend sending { variantId, quantity }
    if (req.body.variantId && req.body.quantity) {
        const variant = await productVariant_model_1.default.findById(req.body.variantId);
        if (!variant)
            throw new AppError_1.AppError("Variant not found", enum_1.StatusCode.NOT_FOUND);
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
    }
    else {
        // Handle guest cart with UUID
        let guestUuid = req.cookies?.guestUuid;
        if (!guestUuid) {
            guestUuid = crypto_1.default.randomUUID();
            res.cookie("guestUuid", guestUuid, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
                maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
            });
        }
        body.uuid = guestUuid;
    }
    const result = await cart_services_1.default.addCart(body);
    res.status(enum_1.StatusCode.CREATED).json({ success: true, message: messages_1.MESSAGES.CART_ADDED_SUCCESSFULLY, data: result });
});
const getCart = (0, catchAsync_1.default)(async (req, res) => {
    let userId = req.user ? String(req.user._id) : undefined;
    let guestUuid = req.cookies?.guestUuid;
    const cart = await cart_services_1.default.getCart(userId, guestUuid);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.CART_FETCHED_SUCCESSFULLY, data: cart });
});
const deleteCart = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    let userId = req.user ? String(req.user._id) : undefined;
    let guestUuid = req.cookies?.guestUuid;
    const deletedCart = await cart_services_1.default.deleteCart(_id, userId, guestUuid);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.CART_DELETED_SUCCESSFULLY, data: deletedCart });
});
const updateCartItem = (0, catchAsync_1.default)(async (req, res) => {
    let userId = req.user ? String(req.user._id) : undefined;
    let guestUuid = req.cookies?.guestUuid;
    const { variantId, quantity } = req.body;
    const updatedCart = await cart_services_1.default.updateCartItemQuantity(userId, guestUuid, variantId, quantity);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: "Cart item updated successfully", data: updatedCart });
});
const removeCartItem = (0, catchAsync_1.default)(async (req, res) => {
    let userId = req.user ? String(req.user._id) : undefined;
    let guestUuid = req.cookies?.guestUuid;
    const { variantId } = req.params;
    const updatedCart = await cart_services_1.default.removeCartItem(userId, guestUuid, variantId);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: "Cart item removed successfully", data: updatedCart });
});
exports.default = {
    addCart,
    getCart,
    deleteCart,
    updateCartItem,
    removeCartItem
};
//# sourceMappingURL=cart.controller.js.map