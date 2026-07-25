import cartModel, { ICart } from "../models/cart.model";
import productModel from "../models/product.model";
import productVariantModel from "../models/productVariant.model";
import colorModel from "../models/color.model";
import sizeModel from "../models/size.model";
import { CreateCartDto } from "../utils/dtos/dtos/cart.dto";
import { MESSAGES } from "../utils/helper/constants/messages";
import { StatusCode } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import { executeTransaction } from "../utils/helper/service.helpers";
import mongoose from "mongoose";

const addCart = async (cartData: CreateCartDto) => {
    const { userId, uuid, products } = cartData;
    if (!userId && !uuid) throw new AppError(MESSAGES.MISSING_CART_IDENTIFIER, StatusCode.BAD_REQUEST);
    const mergedProducts = products.reduce((acc, current) => {
        const existing = acc.find(item => item.productVariantStockId === current.productVariantStockId);
        if (existing) {
            existing.quantityOrderedByUser += current.quantityOrderedByUser;
        } else {
            acc.push({ ...current });
        }
        return acc;
    }, [] as typeof products);

    const cartProducts = [];
    for (const item of mergedProducts) {
        const variant = await productVariantModel.findById(item.productVariantStockId);
        if (!variant || !variant.isActive) throw new AppError(MESSAGES.VARIANT_UNAVAILABLE, StatusCode.NOT_FOUND);
        if (variant.stockQuantity < item.quantityOrderedByUser) {
            throw new AppError(`Only ${variant.stockQuantity} left in stock`, StatusCode.BAD_REQUEST);
        }

        const product = await productModel.findById(item.productId);
        if (!product || !product.isActive) throw new AppError(MESSAGES.PRODUCT_UNAVAILABLE, StatusCode.NOT_FOUND);

        if (variant.productId.toString() !== product._id.toString()) {
            throw new AppError(MESSAGES.VARIANT_MISMATCH, StatusCode.BAD_REQUEST);
        }

        const color = await colorModel.findById(variant.colorId);
        if (!color) throw new AppError(MESSAGES.REFERENCED_COLOR_NOT_FOUND, StatusCode.NOT_FOUND);

        const size = await sizeModel.findById(variant.sizeId);
        if (!size) throw new AppError(MESSAGES.REFERENCED_SIZE_NOT_FOUND, StatusCode.NOT_FOUND);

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
    const query: { userId?: string; uuid?: string | null } = userId ? { userId } : { uuid: uuid || null };

    const cart = await cartModel.findOne(query);

    if (cart) {
        // Update existing cart
        for (const newItem of cartProducts) {
            const existingItemIndex = cart.products.findIndex(p =>
                p.productVariantStockId.toString() === newItem.productVariantStockId.toString()
            );
            if (existingItemIndex > -1) {
                // Update qty
                const existingItem = cart.products[existingItemIndex];
                if (existingItem) {
                    const newQty = existingItem.quantityOrderedByUser + newItem.quantityOrderedByUser;
                    const variant = await productVariantModel.findById(newItem.productVariantStockId);
                    if (variant!.stockQuantity < newQty) {
                        throw new AppError(`Only ${variant!.stockQuantity} left in stock`, StatusCode.BAD_REQUEST);
                    }
                    existingItem.quantityOrderedByUser = newQty;
                    existingItem.variantPrice = newItem.variantPrice;
                    existingItem.subtotal = newQty * newItem.variantPrice;
                }
            } else {
                // Add new item
                cart.products.push(newItem as typeof cart.products[0]);
            }
        }
        await cartModel.updateOne({ _id: cart._id }, { products: cart.products });
        return cart;
    } else {
        const newCartData: Partial<ICart> = {
            userId: userId ? new mongoose.Types.ObjectId(userId) : null,
            uuid: userId ? null : (uuid || null),
            products: cartProducts as ICart["products"]
        };

        // 7 days expiration for guest carts
        if (!userId && uuid) {
            const expireDate = new Date();
            expireDate.setDate(expireDate.getDate() + 7);
            newCartData.expireAt = expireDate;
        }

        const newCart = await cartModel.create(newCartData);
        return newCart;
    }
}

import saleModel from "../models/sale.model";
import { DiscountType, ApplyOnType } from "../utils/helper/constants/enum";

const getCart = async (userId?: string, uuid?: string) => {
    if (!userId && !uuid) return { products: [] };

    const query: any = userId ? { userId } : { uuid };
    const cartDoc = await cartModel.findOne(query);

    if (!cartDoc) return { products: [] };

    const cart = cartDoc.toObject();

    // Calculate active sales and apply them
    const activeSales = await saleModel.find({
        isActive: true,
        startDate: { $lte: new Date() },
        endDate: { $gte: new Date() }
    });

    let cartUpdated = false;
    const productsToSave = [];
    const productsToReturn = [];

    for (const item of cart.products) {
        const product = await productModel.findOne({ _id: item.productId, isDeleted: false, isActive: true });
        if (!product) {
            cartUpdated = true;
            continue;
        }

        const variant = await productVariantModel.findOne({ _id: item.productVariantStockId, isDeleted: false, isActive: true });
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
            if (item.quantityOrderedByUser === 0) continue; // Out of stock
        }
        
        // This object represents what we save back to the DB (base price, no sale discounts applied)
        productsToSave.push({ ...item, subtotal: item.variantPrice * item.quantityOrderedByUser });

        let bestDiscountAmt = 0;
        for (const sale of activeSales) {
            let applies = false;
            if (sale.applyOn === ApplyOnType.PRODUCT && sale.productIds?.some(id => id.toString() === product._id.toString())) applies = true;
            if (sale.applyOn === ApplyOnType.CATEGORY && sale.categoryIds?.some(id => id.toString() === product.categoryId.toString())) applies = true;
            if (sale.applyOn === ApplyOnType.BRAND && sale.brandIds?.some(id => id.toString() === product.brandId.toString())) applies = true;
            if (sale.applyOn === ApplyOnType.EVERYTHING) applies = true;

            if (applies) {
                let discountAmt = 0;
                if (sale.discountType === DiscountType.FIXED) {
                    discountAmt = sale.discountValue;
                } else if (sale.discountType === DiscountType.PERCENTAGE) {
                    discountAmt = item.variantPrice * (sale.discountValue / 100);
                }
                if (discountAmt > bestDiscountAmt) bestDiscountAmt = discountAmt;
            }
        }

        if (bestDiscountAmt > item.variantPrice) bestDiscountAmt = item.variantPrice;
        
        // Create a frontend-specific object with discounted prices
        const returnItem = { ...item };
        (returnItem as any).originalPrice = returnItem.variantPrice;
        (returnItem as any).saleDiscount = bestDiscountAmt;
        returnItem.variantPrice = returnItem.variantPrice - bestDiscountAmt;
        returnItem.subtotal = returnItem.variantPrice * returnItem.quantityOrderedByUser;
        productsToReturn.push(returnItem);
    }

    if (cartUpdated) {
        // Update the cart document in the database with the BASE prices
        await cartModel.updateOne({ _id: cartDoc._id }, { products: productsToSave });
    }

    cart.products = productsToReturn as any;
    return cart;
}

const deleteCart = async (_id: string, userId?: string, uuid?: string) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);

    const cart = await cartModel.findById(_id);
    if (!cart) throw new AppError(MESSAGES.CART_NOT_FOUND, StatusCode.NOT_FOUND);

    // Ownership check
    if (userId) {
        if (cart.userId?.toString() !== userId) throw new AppError(MESSAGES.CART_NOT_FOUND, StatusCode.NOT_FOUND);
    } else if (uuid) {
        if (cart.uuid !== uuid) throw new AppError(MESSAGES.CART_NOT_FOUND, StatusCode.NOT_FOUND);
    } else {
        throw new AppError(MESSAGES.CART_NOT_FOUND, StatusCode.NOT_FOUND);
    }

    const deletedCart = await cartModel.findByIdAndDelete(_id);
    return deletedCart;
}

const updateCartItemQuantity = async (userId: string | undefined, uuid: string | undefined, variantId: string, quantity: number) => {
    if (!userId && !uuid) throw new AppError(MESSAGES.MISSING_CART_IDENTIFIER, StatusCode.BAD_REQUEST);
    if (!variantId || quantity === undefined) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);

    const query: { userId?: string; uuid?: string | null } = userId ? { userId } : { uuid: uuid || null };
    const cart = await cartModel.findOne(query);

    if (!cart) throw new AppError(MESSAGES.CART_NOT_FOUND, StatusCode.NOT_FOUND);

    if (quantity <= 0) {
        return await removeCartItem(userId, uuid, variantId);
    }

    const existingItemIndex = cart.products.findIndex(p => p.productVariantStockId.toString() === variantId);
    if (existingItemIndex === -1) throw new AppError(MESSAGES.PRODUCT_NOT_FOUND, StatusCode.NOT_FOUND);

    const existingItem = cart.products[existingItemIndex];
    if (!existingItem) throw new AppError("Item not found", StatusCode.BAD_REQUEST);
    const variant = await productVariantModel.findById(variantId);
    if (!variant) throw new AppError(MESSAGES.PRODUCTVARIANT_NOT_FOUND, StatusCode.NOT_FOUND);

    if (variant.stockQuantity < quantity) {
        throw new AppError(`Only ${variant.stockQuantity} left in stock`, StatusCode.BAD_REQUEST);
    }

    existingItem.quantityOrderedByUser = quantity;
    existingItem.subtotal = quantity * existingItem.variantPrice;

    await cartModel.updateOne({ _id: cart._id }, { products: cart.products });
    return cart;
}

const removeCartItem = async (userId: string | undefined, uuid: string | undefined, variantId: string) => {
    if (!userId && !uuid) throw new AppError(MESSAGES.MISSING_CART_IDENTIFIER, StatusCode.BAD_REQUEST);
    if (!variantId) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);

    const query: { userId?: string; uuid?: string | null } = userId ? { userId } : { uuid: uuid || null };
    const cart = await cartModel.findOne(query);

    if (!cart) throw new AppError(MESSAGES.CART_NOT_FOUND, StatusCode.NOT_FOUND);

    const initialLength = cart.products.length;
    cart.products = cart.products.filter(p => p.productVariantStockId.toString() !== variantId);

    if (cart.products.length === initialLength) {
        throw new AppError(MESSAGES.PRODUCT_NOT_FOUND, StatusCode.NOT_FOUND);
    }

    if (cart.products.length === 0) {
        await cartModel.findByIdAndDelete(cart._id);
        return { message: "Cart deleted successfully", products: [] };
    }

    await cartModel.updateOne({ _id: cart._id }, { products: cart.products });
    return cart;
}

const mergeGuestCart = async (userId: string, guestUuid: string) => {
    try {
        // Claim the guest cart (no transaction needed for standalone MongoDB)
        const guestCart = await cartModel.findOneAndUpdate(
            { uuid: guestUuid, "products.0": { $exists: true } },
            { uuid: null, userId: new mongoose.Types.ObjectId(userId) },
            { returnDocument: 'after' }
        );
        if (!guestCart || guestCart.products.length === 0) return;

        let userCart = await cartModel.findOne({ userId, _id: { $ne: guestCart._id } });
        if (!userCart) {
            // No user cart existed, guestCart is already updated to be the user's cart
            await cartModel.updateOne({ _id: guestCart._id }, { $unset: { expireAt: 1 } });
            return;
        }

        // Merge products
        for (const guestItem of guestCart.products) {
            const variant = await productVariantModel.findById(guestItem.productVariantStockId);
            if (!variant || !variant.isActive || variant.stockQuantity <= 0) continue;

            const allowedQuantity = Math.min(guestItem.quantityOrderedByUser, variant.stockQuantity);
            guestItem.quantityOrderedByUser = allowedQuantity;
            guestItem.variantPrice = variant.variantPrice;
            guestItem.subtotal = allowedQuantity * variant.variantPrice;

            const existingItemIndex = userCart.products.findIndex(p =>
                p.productVariantStockId.toString() === guestItem.productVariantStockId.toString()
            );

            if (existingItemIndex > -1) {
                const existingItem = userCart.products[existingItemIndex];
                if (existingItem) {
                    const combinedQuantity = existingItem.quantityOrderedByUser + guestItem.quantityOrderedByUser;
                    const cappedCombinedQuantity = Math.min(combinedQuantity, variant.stockQuantity);
                    existingItem.quantityOrderedByUser = cappedCombinedQuantity;
                    existingItem.variantPrice = variant.variantPrice;
                    existingItem.subtotal = existingItem.quantityOrderedByUser * existingItem.variantPrice;
                }
            } else {
                userCart.products.push(guestItem);
            }
        }

        await userCart.save();
        await cartModel.findByIdAndDelete(guestCart._id);
    } catch (err) {
        // Log but don't crash login/register if cart merge fails
        console.error("[mergeGuestCart] Non-critical error merging guest cart:", err);
    }
}

export default {
    addCart,
    getCart,
    deleteCart,
    updateCartItemQuantity,
    removeCartItem,
    mergeGuestCart
}

