"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const cart_model_1 = __importDefault(require("../models/cart.model"));
const product_model_1 = __importDefault(require("../models/product.model"));
const productVariant_model_1 = __importDefault(require("../models/productVariant.model"));
const color_model_1 = __importDefault(require("../models/color.model"));
const size_model_1 = __importDefault(require("../models/size.model"));
const messages_1 = require("../utils/helper/constants/messages");
const enum_1 = require("../utils/helper/constants/enum");
const AppError_1 = require("../utils/helper/AppError");
const mongoose_1 = __importDefault(require("mongoose"));
const addCart = async (cartData) => {
    const { userId, uuid, products } = cartData;
    if (!userId && !uuid)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_CART_IDENTIFIER, enum_1.StatusCode.BAD_REQUEST);
    const mergedProducts = products.reduce((acc, current) => {
        const existing = acc.find(item => item.productVariantStockId === current.productVariantStockId);
        if (existing) {
            existing.quantityOrderedByUser += current.quantityOrderedByUser;
        }
        else {
            acc.push({ ...current });
        }
        return acc;
    }, []);
    const cartProducts = [];
    for (const item of mergedProducts) {
        const variant = await productVariant_model_1.default.findById(item.productVariantStockId);
        if (!variant || !variant.isActive)
            throw new AppError_1.AppError(messages_1.MESSAGES.VARIANT_UNAVAILABLE, enum_1.StatusCode.NOT_FOUND);
        if (variant.stockQuantity < item.quantityOrderedByUser) {
            throw new AppError_1.AppError(`Only ${variant.stockQuantity} left in stock`, enum_1.StatusCode.BAD_REQUEST);
        }
        const product = await product_model_1.default.findById(item.productId);
        if (!product || !product.isActive)
            throw new AppError_1.AppError(messages_1.MESSAGES.PRODUCT_UNAVAILABLE, enum_1.StatusCode.NOT_FOUND);
        if (variant.productId.toString() !== product._id.toString()) {
            throw new AppError_1.AppError(messages_1.MESSAGES.VARIANT_MISMATCH, enum_1.StatusCode.BAD_REQUEST);
        }
        const color = await color_model_1.default.findById(variant.colorId);
        if (!color)
            throw new AppError_1.AppError(messages_1.MESSAGES.REFERENCED_COLOR_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
        const size = await size_model_1.default.findById(variant.sizeId);
        if (!size)
            throw new AppError_1.AppError(messages_1.MESSAGES.REFERENCED_SIZE_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
        cartProducts.push({
            productId: product._id,
            productVariantStockId: variant._id,
            productName: product.productName,
            productImage: product.productImages[0]?.url || "",
            colorName: color.productColorName,
            sizeName: size.sizeName,
            variantPrice: variant.variantPrice,
            quantityOrderedByUser: item.quantityOrderedByUser,
            subtotal: variant.variantPrice * item.quantityOrderedByUser,
        });
    }
    // Determine query based on guest vs user
    const query = userId ? { userId } : { uuid: uuid || null };
    const cart = await cart_model_1.default.findOne(query);
    if (cart) {
        // Update existing cart
        for (const newItem of cartProducts) {
            const existingItemIndex = cart.products.findIndex(p => p.productVariantStockId.toString() === newItem.productVariantStockId.toString());
            if (existingItemIndex > -1) {
                // Update qty
                const existingItem = cart.products[existingItemIndex];
                if (existingItem) {
                    const newQty = existingItem.quantityOrderedByUser + newItem.quantityOrderedByUser;
                    const variant = await productVariant_model_1.default.findById(newItem.productVariantStockId);
                    if (variant.stockQuantity < newQty) {
                        throw new AppError_1.AppError(`Only ${variant.stockQuantity} left in stock`, enum_1.StatusCode.BAD_REQUEST);
                    }
                    existingItem.quantityOrderedByUser = newQty;
                    existingItem.variantPrice = newItem.variantPrice;
                    existingItem.subtotal = newQty * newItem.variantPrice;
                }
            }
            else {
                // Add new item
                cart.products.push(newItem);
            }
        }
        await cart_model_1.default.updateOne({ _id: cart._id }, { products: cart.products });
        return cart;
    }
    else {
        const newCartData = {
            userId: userId ? new mongoose_1.default.Types.ObjectId(userId) : null,
            uuid: userId ? null : (uuid || null),
            products: cartProducts
        };
        // 7 days expiration for guest carts
        if (!userId && uuid) {
            const expireDate = new Date();
            expireDate.setDate(expireDate.getDate() + 7);
            newCartData.expireAt = expireDate;
        }
        const newCart = await cart_model_1.default.create(newCartData);
        return newCart;
    }
};
const sale_model_1 = __importDefault(require("../models/sale.model"));
const enum_2 = require("../utils/helper/constants/enum");
const getCart = async (userId, uuid) => {
    if (!userId && !uuid)
        return { products: [] };
    const query = userId ? { userId } : { uuid };
    const cartDoc = await cart_model_1.default.findOne(query);
    if (!cartDoc)
        return { products: [] };
    const cart = cartDoc.toObject();
    // Calculate active sales and apply them
    const activeSales = await sale_model_1.default.find({
        isActive: true,
        startDate: { $lte: new Date() },
        endDate: { $gte: new Date() }
    });
    let cartUpdated = false;
    const productsToSave = [];
    const productsToReturn = [];
    for (const item of cart.products) {
        const product = await product_model_1.default.findOne({ _id: item.productId, isDeleted: false, isActive: true });
        if (!product) {
            cartUpdated = true;
            continue;
        }
        const variant = await productVariant_model_1.default.findOne({ _id: item.productVariantStockId, isDeleted: false, isActive: true });
        if (!variant) {
            cartUpdated = true;
            continue;
        }
        if (item.variantPrice !== variant.variantPrice) {
            item.variantPrice = variant.variantPrice;
            cartUpdated = true;
        }
        if (item.quantityOrderedByUser > variant.stockQuantity) {
            item.quantityOrderedByUser = variant.stockQuantity;
            cartUpdated = true;
            if (item.quantityOrderedByUser === 0)
                continue; // Out of stock
        }
        // This object represents what we save back to the DB (base price, no sale discounts applied)
        productsToSave.push({ ...item, subtotal: item.variantPrice * item.quantityOrderedByUser });
        let bestDiscountAmt = 0;
        for (const sale of activeSales) {
            let applies = false;
            if (sale.applyOn === enum_2.ApplyOnType.PRODUCT && sale.productIds?.some(id => id.toString() === product._id.toString()))
                applies = true;
            if (sale.applyOn === enum_2.ApplyOnType.CATEGORY && sale.categoryIds?.some(id => id.toString() === product.categoryId.toString()))
                applies = true;
            if (sale.applyOn === enum_2.ApplyOnType.BRAND && sale.brandIds?.some(id => id.toString() === product.brandId.toString()))
                applies = true;
            if (sale.applyOn === enum_2.ApplyOnType.EVERYTHING)
                applies = true;
            if (applies) {
                let discountAmt = 0;
                if (sale.discountType === enum_2.DiscountType.FIXED) {
                    discountAmt = sale.discountValue;
                }
                else if (sale.discountType === enum_2.DiscountType.PERCENTAGE) {
                    discountAmt = item.variantPrice * (sale.discountValue / 100);
                }
                if (discountAmt > bestDiscountAmt)
                    bestDiscountAmt = discountAmt;
            }
        }
        if (bestDiscountAmt > item.variantPrice)
            bestDiscountAmt = item.variantPrice;
        // Create a frontend-specific object with discounted prices
        const returnItem = { ...item };
        returnItem.originalPrice = returnItem.variantPrice;
        returnItem.saleDiscount = bestDiscountAmt;
        returnItem.variantPrice = returnItem.variantPrice - bestDiscountAmt;
        returnItem.subtotal = returnItem.variantPrice * returnItem.quantityOrderedByUser;
        productsToReturn.push(returnItem);
    }
    if (cartUpdated) {
        // Update the cart document in the database with the BASE prices
        await cart_model_1.default.updateOne({ _id: cartDoc._id }, { products: productsToSave });
    }
    cart.products = productsToReturn;
    return cart;
};
const deleteCart = async (_id, userId, uuid) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const cart = await cart_model_1.default.findById(_id);
    if (!cart)
        throw new AppError_1.AppError(messages_1.MESSAGES.CART_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    // Ownership check
    if (userId) {
        if (cart.userId?.toString() !== userId)
            throw new AppError_1.AppError(messages_1.MESSAGES.CART_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    }
    else if (uuid) {
        if (cart.uuid !== uuid)
            throw new AppError_1.AppError(messages_1.MESSAGES.CART_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    }
    else {
        throw new AppError_1.AppError(messages_1.MESSAGES.CART_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    }
    const deletedCart = await cart_model_1.default.findByIdAndDelete(_id);
    return deletedCart;
};
const updateCartItemQuantity = async (userId, uuid, variantId, quantity) => {
    if (!userId && !uuid)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_CART_IDENTIFIER, enum_1.StatusCode.BAD_REQUEST);
    if (!variantId || quantity === undefined)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const query = userId ? { userId } : { uuid: uuid || null };
    const cart = await cart_model_1.default.findOne(query);
    if (!cart)
        throw new AppError_1.AppError(messages_1.MESSAGES.CART_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    if (quantity <= 0) {
        return await removeCartItem(userId, uuid, variantId);
    }
    const existingItemIndex = cart.products.findIndex(p => p.productVariantStockId.toString() === variantId);
    if (existingItemIndex === -1)
        throw new AppError_1.AppError(messages_1.MESSAGES.PRODUCT_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    const existingItem = cart.products[existingItemIndex];
    if (!existingItem)
        throw new AppError_1.AppError("Item not found", enum_1.StatusCode.BAD_REQUEST);
    const variant = await productVariant_model_1.default.findById(variantId);
    if (!variant)
        throw new AppError_1.AppError(messages_1.MESSAGES.PRODUCTVARIANT_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    if (variant.stockQuantity < quantity) {
        throw new AppError_1.AppError(`Only ${variant.stockQuantity} left in stock`, enum_1.StatusCode.BAD_REQUEST);
    }
    existingItem.quantityOrderedByUser = quantity;
    existingItem.subtotal = quantity * existingItem.variantPrice;
    await cart_model_1.default.updateOne({ _id: cart._id }, { products: cart.products });
    return cart;
};
const removeCartItem = async (userId, uuid, variantId) => {
    if (!userId && !uuid)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_CART_IDENTIFIER, enum_1.StatusCode.BAD_REQUEST);
    if (!variantId)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const query = userId ? { userId } : { uuid: uuid || null };
    const cart = await cart_model_1.default.findOne(query);
    if (!cart)
        throw new AppError_1.AppError(messages_1.MESSAGES.CART_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    const initialLength = cart.products.length;
    cart.products = cart.products.filter(p => p.productVariantStockId.toString() !== variantId);
    if (cart.products.length === initialLength) {
        throw new AppError_1.AppError(messages_1.MESSAGES.PRODUCT_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    }
    if (cart.products.length === 0) {
        await cart_model_1.default.findByIdAndDelete(cart._id);
        return { message: "Cart deleted successfully", products: [] };
    }
    await cart_model_1.default.updateOne({ _id: cart._id }, { products: cart.products });
    return cart;
};
const mergeGuestCart = async (userId, guestUuid) => {
    try {
        // Claim the guest cart (no transaction needed for standalone MongoDB)
        const guestCart = await cart_model_1.default.findOneAndUpdate({ uuid: guestUuid, "products.0": { $exists: true } }, { uuid: null, userId: new mongoose_1.default.Types.ObjectId(userId) }, { returnDocument: 'after' });
        if (!guestCart || guestCart.products.length === 0)
            return;
        let userCart = await cart_model_1.default.findOne({ userId, _id: { $ne: guestCart._id } });
        if (!userCart) {
            // No user cart existed, guestCart is already updated to be the user's cart
            await cart_model_1.default.updateOne({ _id: guestCart._id }, { $unset: { expireAt: 1 } });
            return;
        }
        // Merge products
        for (const guestItem of guestCart.products) {
            const variant = await productVariant_model_1.default.findById(guestItem.productVariantStockId);
            if (!variant || !variant.isActive || variant.stockQuantity <= 0)
                continue;
            const allowedQuantity = Math.min(guestItem.quantityOrderedByUser, variant.stockQuantity);
            guestItem.quantityOrderedByUser = allowedQuantity;
            guestItem.variantPrice = variant.variantPrice;
            guestItem.subtotal = allowedQuantity * variant.variantPrice;
            const existingItemIndex = userCart.products.findIndex(p => p.productVariantStockId.toString() === guestItem.productVariantStockId.toString());
            if (existingItemIndex > -1) {
                const existingItem = userCart.products[existingItemIndex];
                if (existingItem) {
                    const combinedQuantity = existingItem.quantityOrderedByUser + guestItem.quantityOrderedByUser;
                    const cappedCombinedQuantity = Math.min(combinedQuantity, variant.stockQuantity);
                    existingItem.quantityOrderedByUser = cappedCombinedQuantity;
                    existingItem.variantPrice = variant.variantPrice;
                    existingItem.subtotal = existingItem.quantityOrderedByUser * existingItem.variantPrice;
                }
            }
            else {
                userCart.products.push(guestItem);
            }
        }
        await userCart.save();
        await cart_model_1.default.findByIdAndDelete(guestCart._id);
    }
    catch (err) {
        // Log but don't crash login/register if cart merge fails
        console.error("[mergeGuestCart] Non-critical error merging guest cart:", err);
    }
};
exports.default = {
    addCart,
    getCart,
    deleteCart,
    updateCartItemQuantity,
    removeCartItem,
    mergeGuestCart
};
//# sourceMappingURL=cart.services.js.map