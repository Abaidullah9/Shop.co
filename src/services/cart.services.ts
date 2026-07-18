import cartModel, { ICart } from "../models/cart.model";
import productModel from "../models/product.model";
import productVariantModel from "../models/productVariant.model";
import colorModel from "../models/color.model";
import sizeModel from "../models/size.model";
import { CreateCartDto } from "../utils/dtos/dtos/cart.dto";
import { MESSAGES } from "../utils/helper/constants/messages";
import mongoose from "mongoose";

const addCart = async (cartData: CreateCartDto) => {
    const { userId, uuid, products } = cartData;
    if (!userId && !uuid) throw new Error(MESSAGES.MISSING_CART_IDENTIFIER);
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
        if (!variant || !variant.isActive) throw new Error(MESSAGES.VARIANT_UNAVAILABLE);
        if (variant.stockQuantity < item.quantityOrderedByUser) {
            throw new Error(`Only ${variant.stockQuantity} left in stock`);
        }

        const product = await productModel.findById(item.productId);
        if (!product || !product.isActive) throw new Error(MESSAGES.PRODUCT_UNAVAILABLE);

        if (variant.productId.toString() !== product._id.toString()) {
            throw new Error(MESSAGES.VARIANT_MISMATCH);
        }

        const color = await colorModel.findById(variant.colorId);
        if (!color) throw new Error(MESSAGES.REFERENCED_COLOR_NOT_FOUND);
        
        const size = await sizeModel.findById(variant.sizeId);
        if (!size) throw new Error(MESSAGES.REFERENCED_SIZE_NOT_FOUND);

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
                        throw new Error(`Only ${variant!.stockQuantity} left in stock`);
                    }
                    existingItem.quantityOrderedByUser = newQty;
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

const getCart = async (userId?: string, uuid?: string) => {
    if (!userId && !uuid) throw new Error(MESSAGES.MISSING_CART_IDENTIFIER);

    // Try userId first
    if (userId) {
        const cart = await cartModel.findOne({ userId });
        if (cart) return cart;
    }

    // Fallback to uuid (covers guest→logged-in with no upstream merge)
    if (uuid) {
        const cart = await cartModel.findOne({ uuid });
        return cart;
    }

    return { products: [] };
}

const deleteCart = async (_id: string, userId?: string, uuid?: string) => {
    if (!_id) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);

    const cart = await cartModel.findById(_id);
    if (!cart) throw new Error(MESSAGES.CART_NOT_FOUND);

    // Ownership check
    if (userId) {
        if (cart.userId?.toString() !== userId) throw new Error(MESSAGES.CART_NOT_FOUND);
    } else if (uuid) {
        if (cart.uuid !== uuid) throw new Error(MESSAGES.CART_NOT_FOUND);
    } else {
        throw new Error(MESSAGES.CART_NOT_FOUND);
    }

    const deletedCart = await cartModel.findByIdAndDelete(_id);
    return deletedCart;
}

const updateCartItemQuantity = async (userId: string | undefined, uuid: string | undefined, variantId: string, quantity: number) => {
    if (!userId && !uuid) throw new Error(MESSAGES.MISSING_CART_IDENTIFIER);
    if (!variantId || quantity === undefined) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);

    const query: { userId?: string; uuid?: string | null } = userId ? { userId } : { uuid: uuid || null };
    const cart = await cartModel.findOne(query);
    
    if (!cart) throw new Error(MESSAGES.CART_NOT_FOUND);

    if (quantity <= 0) {
        return await removeCartItem(userId, uuid, variantId);
    }

    const existingItemIndex = cart.products.findIndex(p => p.productVariantStockId.toString() === variantId);
    if (existingItemIndex === -1) throw new Error(MESSAGES.PRODUCT_NOT_FOUND);

    const existingItem = cart.products[existingItemIndex];
    if (!existingItem) throw new Error("Item not found");
    const variant = await productVariantModel.findById(variantId);
    if (!variant) throw new Error(MESSAGES.PRODUCTVARIANT_NOT_FOUND);

    if (variant.stockQuantity < quantity) {
        throw new Error(`Only ${variant.stockQuantity} left in stock`);
    }

    existingItem.quantityOrderedByUser = quantity;
    existingItem.subtotal = quantity * existingItem.variantPrice;

    await cartModel.updateOne({ _id: cart._id }, { products: cart.products });
    return cart;
}

const removeCartItem = async (userId: string | undefined, uuid: string | undefined, variantId: string) => {
    if (!userId && !uuid) throw new Error(MESSAGES.MISSING_CART_IDENTIFIER);
    if (!variantId) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);

    const query: { userId?: string; uuid?: string | null } = userId ? { userId } : { uuid: uuid || null };
    const cart = await cartModel.findOne(query);

    if (!cart) throw new Error(MESSAGES.CART_NOT_FOUND);

    const initialLength = cart.products.length;
    cart.products = cart.products.filter(p => p.productVariantStockId.toString() !== variantId);

    if (cart.products.length === initialLength) {
        throw new Error(MESSAGES.PRODUCT_NOT_FOUND);
    }

    if (cart.products.length === 0) {
        return await cartModel.findByIdAndDelete(cart._id);
    }

    await cartModel.updateOne({ _id: cart._id }, { products: cart.products });
    return cart;
}

const mergeGuestCart = async (userId: string, guestUuid: string) => {
    const session = await mongoose.startSession();
    await session.withTransaction(async () => {
        // Atomically claim the guest cart to prevent race condition during rapid concurrent logins
        const guestCart = await cartModel.findOneAndUpdate(
            { uuid: guestUuid, "products.0": { $exists: true } },
            { uuid: null, userId: new mongoose.Types.ObjectId(userId) },
            { new: true, session }
        );
        if (!guestCart || guestCart.products.length === 0) return;

        let userCart = await cartModel.findOne({ userId, _id: { $ne: guestCart._id } }).session(session);
        if (!userCart) {
            // No user cart existed, guestCart is already updated to be the user's cart
            await cartModel.updateOne({ _id: guestCart._id }, { $unset: { expireAt: 1 } }, { session });
            return;
        }

        // Merge products
        for (const guestItem of guestCart.products) {
            const variant = await productVariantModel.findById(guestItem.productVariantStockId).session(session);
            if (!variant || !variant.isActive || variant.stockQuantity <= 0) continue; // Silently remove

            // Cap the quantity to available stock
            const allowedQuantity = Math.min(guestItem.quantityOrderedByUser, variant.stockQuantity);
            guestItem.quantityOrderedByUser = allowedQuantity;
            guestItem.variantPrice = variant.variantPrice; // Update to fresh price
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
        
        await userCart.save({ session });
        await cartModel.findByIdAndDelete(guestCart._id).session(session);
    });
    session.endSession();
}

export default {
    addCart,
    getCart,
    deleteCart,
    updateCartItemQuantity,
    removeCartItem,
    mergeGuestCart
}

