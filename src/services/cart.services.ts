import mongoose from "mongoose";
import cartModel, { ICart } from "../models/cart.model";
import productModel from "../models/product.model";
import productVariantModel from "../models/productVariant.model";
import colorModel from "../models/color.model";
import sizeModel from "../models/size.model";
import saleModel from "../models/sale.model";
import { CreateCartDto } from "../utils/dtos/cart.dto";
import { MESSAGES } from "../utils/helper/constants/messages";
import { StatusCode } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import { calculateBestSaleDiscount, validateObjectId } from "../utils/helper/helper.functions";
import logger from "../utils/helper/logger";

interface AddCartInput extends Partial<CreateCartDto> {
    variantId?: string;
    quantity?: number;
}

const addCart = async (cartData: AddCartInput) => {
    const { userId, uuid } = cartData;
    if (!userId && !uuid) throw new AppError(MESSAGES.MISSING_CART_IDENTIFIER, StatusCode.BAD_REQUEST);

    let products = cartData.products;

    // Resolve single-item shorthand { variantId, quantity } inside service layer
    if ((!products || products.length === 0) && cartData.variantId && cartData.quantity !== undefined) {
        validateObjectId(cartData.variantId, "variant ID");
        if (cartData.quantity <= 0) {
            throw new AppError("Quantity must be at least 1.", StatusCode.BAD_REQUEST);
        }
        const variant = await productVariantModel.findOne({
            _id: cartData.variantId,
            isActive: true,
            isDeleted: { $ne: true },
        });
        if (!variant) throw new AppError(MESSAGES.VARIANT_UNAVAILABLE, StatusCode.NOT_FOUND);

        products = [
            {
                productId: String(variant.productId),
                productVariantStockId: cartData.variantId,
                quantityOrderedByUser: cartData.quantity,
            },
        ];
    }

    if (!products || products.length === 0) {
        throw new AppError("Cart must contain at least one product.", StatusCode.BAD_REQUEST);
    }

    const mergedProducts = products.reduce(
        (acc, current) => {
            const existing = acc.find((item) => item.productVariantStockId === current.productVariantStockId);
            if (existing) {
                existing.quantityOrderedByUser += current.quantityOrderedByUser;
            } else {
                acc.push({ ...current });
            }
            return acc;
        },
        [] as typeof products
    );

    const cartProducts = [];
    for (const item of mergedProducts) {
        const variant = await productVariantModel.findOne({
            _id: item.productVariantStockId,
            isActive: true,
            isDeleted: { $ne: true },
        });
        if (!variant) throw new AppError(MESSAGES.VARIANT_UNAVAILABLE, StatusCode.NOT_FOUND);
        if (variant.stockQuantity < item.quantityOrderedByUser) {
            throw new AppError(`Only ${variant.stockQuantity} left in stock`, StatusCode.BAD_REQUEST);
        }

        const product = await productModel.findOne({
            _id: item.productId,
            isActive: true,
            isDeleted: false,
        });
        if (!product) throw new AppError(MESSAGES.PRODUCT_UNAVAILABLE, StatusCode.NOT_FOUND);

        if (variant.productId.toString() !== product._id.toString()) {
            throw new AppError(MESSAGES.VARIANT_MISMATCH, StatusCode.BAD_REQUEST);
        }

        const [color, size] = await Promise.all([
            colorModel.findById(variant.colorId),
            sizeModel.findById(variant.sizeId),
        ]);
        if (!color) throw new AppError(MESSAGES.REFERENCED_COLOR_NOT_FOUND, StatusCode.NOT_FOUND);
        if (!size) throw new AppError(MESSAGES.REFERENCED_SIZE_NOT_FOUND, StatusCode.NOT_FOUND);

        const matchingColorImage = product.productImages.find(
            (img) => img.colorId && String(img.colorId) === String(variant.colorId)
        );
        const primaryImage = product.productImages.find((img) => img.isPrimary);

        cartProducts.push({
            productId: product._id,
            productVariantStockId: variant._id,
            productName: product.productName,
            productImage: matchingColorImage?.url || primaryImage?.url || product.productImages[0]?.url || "",
            colorName: color.productColorName,
            sizeName: size.sizeName,
            variantPrice: variant.variantPrice,
            quantityOrderedByUser: item.quantityOrderedByUser,
            subtotal: variant.variantPrice * item.quantityOrderedByUser,
        });
    }

    const query: { userId?: string; uuid?: string | null } = userId ? { userId } : { uuid: uuid || null };
    const cart = await cartModel.findOne(query);

    if (cart) {
        for (const newItem of cartProducts) {
            const existingItemIndex = cart.products.findIndex(
                (p) => p.productVariantStockId.toString() === newItem.productVariantStockId.toString()
            );
            if (existingItemIndex > -1) {
                const existingItem = cart.products[existingItemIndex];
                if (existingItem) {
                    const newQty = existingItem.quantityOrderedByUser + newItem.quantityOrderedByUser;
                    const variant = await productVariantModel.findById(newItem.productVariantStockId);
                    if (!variant || variant.stockQuantity < newQty) {
                        throw new AppError(`Only ${variant?.stockQuantity ?? 0} left in stock`, StatusCode.BAD_REQUEST);
                    }
                    existingItem.quantityOrderedByUser = newQty;
                    existingItem.variantPrice = newItem.variantPrice;
                    existingItem.subtotal = newQty * newItem.variantPrice;
                }
            } else {
                cart.products.push(newItem as ICart["products"][number]);
            }
        }
        await cartModel.updateOne({ _id: cart._id }, { products: cart.products });
        return cart;
    }

    const newCartData: Partial<ICart> = {
        userId: userId ? new mongoose.Types.ObjectId(userId) : null,
        uuid: userId ? null : uuid || null,
        products: cartProducts as ICart["products"],
    };

    if (!userId && uuid) {
        const expireDate = new Date();
        expireDate.setDate(expireDate.getDate() + 7);
        newCartData.expireAt = expireDate;
    }

    return cartModel.create(newCartData);
};

const getCart = async (userId?: string, uuid?: string) => {
    if (!userId && !uuid) return { products: [] };

    const query = userId ? { userId } : { uuid };
    const cartDoc = await cartModel.findOne(query);
    if (!cartDoc) return { products: [] };

    const cart = cartDoc.toObject();
    if (cart.products.length === 0) return cart;

    const now = new Date();
    const productIds = cart.products.map((item) => item.productId);
    const variantIds = cart.products.map((item) => item.productVariantStockId);

    // Batch fetch products, variants, and active sales (eliminates N+1 queries)
    const [productsList, variantsList, activeSales] = await Promise.all([
        productModel.find({ _id: { $in: productIds }, isDeleted: false, isActive: true }).lean(),
        productVariantModel.find({ _id: { $in: variantIds }, isDeleted: { $ne: true }, isActive: true }).lean(),
        saleModel
            .find({
                isActive: true,
                startDate: { $lte: now },
                endDate: { $gte: now },
            })
            .lean(),
    ]);

    const productMap = new Map(productsList.map((p) => [String(p._id), p]));
    const variantMap = new Map(variantsList.map((v) => [String(v._id), v]));

    let cartUpdated = false;
    const productsToSave: ICart["products"] = [];
    const productsToReturn: Record<string, unknown>[] = [];

    for (const item of cart.products) {
        const product = productMap.get(String(item.productId));
        if (!product) {
            cartUpdated = true;
            continue;
        }

        const variant = variantMap.get(String(item.productVariantStockId));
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
            if (item.quantityOrderedByUser <= 0) continue;
        }

        productsToSave.push({
            ...item,
            subtotal: Number((item.variantPrice * item.quantityOrderedByUser).toFixed(2)),
        });

        const { finalPrice, discountAmount } = calculateBestSaleDiscount(
            item.variantPrice,
            product,
            activeSales
        );

        productsToReturn.push({
            ...item,
            originalPrice: item.variantPrice,
            saleDiscount: discountAmount,
            variantPrice: finalPrice,
            maxQuantity: variant.stockQuantity,
            subtotal: Number((finalPrice * item.quantityOrderedByUser).toFixed(2)),
        });
    }

    if (cartUpdated) {
        await cartModel.updateOne({ _id: cartDoc._id }, { products: productsToSave });
    }

    return {
        ...cart,
        products: productsToReturn,
    };
};

const deleteCart = async (_id: string, userId?: string, uuid?: string) => {
    validateObjectId(_id, "cart ID");

    const cart = await cartModel.findById(_id);
    if (!cart) throw new AppError(MESSAGES.CART_NOT_FOUND, StatusCode.NOT_FOUND);

    const isOwner = Boolean(
        (userId && cart.userId?.toString() === userId) || (!userId && uuid && cart.uuid === uuid)
    );
    if (!isOwner) throw new AppError(MESSAGES.CART_NOT_FOUND, StatusCode.NOT_FOUND);

    return cartModel.findByIdAndDelete(_id);
};

const updateCartItemQuantity = async (
    userId: string | undefined,
    uuid: string | undefined,
    variantId: string,
    quantity: number
) => {
    if (!userId && !uuid) throw new AppError(MESSAGES.MISSING_CART_IDENTIFIER, StatusCode.BAD_REQUEST);
    validateObjectId(variantId, "variant ID");
    if (quantity === undefined) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);

    const query: { userId?: string; uuid?: string | null } = userId ? { userId } : { uuid: uuid || null };
    const cart = await cartModel.findOne(query);
    if (!cart) throw new AppError(MESSAGES.CART_NOT_FOUND, StatusCode.NOT_FOUND);

    if (quantity <= 0) {
        return removeCartItem(userId, uuid, variantId);
    }

    const existingItemIndex = cart.products.findIndex(
        (p) => p.productVariantStockId.toString() === variantId
    );
    if (existingItemIndex === -1) throw new AppError(MESSAGES.PRODUCT_NOT_FOUND, StatusCode.NOT_FOUND);

    const existingItem = cart.products[existingItemIndex];
    if (!existingItem) throw new AppError("Item not found", StatusCode.BAD_REQUEST);

    const variant = await productVariantModel.findOne({
        _id: variantId,
        isActive: true,
        isDeleted: { $ne: true },
    });
    if (!variant) throw new AppError(MESSAGES.PRODUCTVARIANT_NOT_FOUND, StatusCode.NOT_FOUND);

    if (variant.stockQuantity < quantity) {
        throw new AppError(`Only ${variant.stockQuantity} left in stock`, StatusCode.BAD_REQUEST);
    }

    existingItem.quantityOrderedByUser = quantity;
    existingItem.variantPrice = variant.variantPrice;
    existingItem.subtotal = Number((quantity * variant.variantPrice).toFixed(2));

    await cartModel.updateOne({ _id: cart._id }, { products: cart.products });
    return cart;
};

const removeCartItem = async (userId: string | undefined, uuid: string | undefined, variantId: string) => {
    if (!userId && !uuid) throw new AppError(MESSAGES.MISSING_CART_IDENTIFIER, StatusCode.BAD_REQUEST);
    validateObjectId(variantId, "variant ID");

    const query: { userId?: string; uuid?: string | null } = userId ? { userId } : { uuid: uuid || null };
    const cart = await cartModel.findOne(query);
    if (!cart) throw new AppError(MESSAGES.CART_NOT_FOUND, StatusCode.NOT_FOUND);

    const initialLength = cart.products.length;
    cart.products = cart.products.filter((p) => p.productVariantStockId.toString() !== variantId);

    if (cart.products.length === initialLength) {
        throw new AppError(MESSAGES.PRODUCT_NOT_FOUND, StatusCode.NOT_FOUND);
    }

    if (cart.products.length === 0) {
        await cartModel.findByIdAndDelete(cart._id);
        return { message: "Cart deleted successfully", products: [] };
    }

    await cartModel.updateOne({ _id: cart._id }, { products: cart.products });
    return cart;
};

const mergeGuestCart = async (userId: string, guestUuid: string) => {
    try {
        const guestCart = await cartModel.findOne({ uuid: guestUuid, "products.0": { $exists: true } });
        if (!guestCart || guestCart.products.length === 0) return;

        const userCart = await cartModel.findOne({ userId });
        if (!userCart) {
            await cartModel.updateOne(
                { _id: guestCart._id },
                { $set: { uuid: null, userId: new mongoose.Types.ObjectId(userId) }, $unset: { expireAt: 1 } }
            );
            return;
        }

        for (const guestItem of guestCart.products) {
            const variant = await productVariantModel.findOne({
                _id: guestItem.productVariantStockId,
                isActive: true,
                isDeleted: { $ne: true },
            });
            if (!variant || variant.stockQuantity <= 0) continue;

            const allowedQuantity = Math.min(guestItem.quantityOrderedByUser, variant.stockQuantity);
            guestItem.quantityOrderedByUser = allowedQuantity;
            guestItem.variantPrice = variant.variantPrice;
            guestItem.subtotal = allowedQuantity * variant.variantPrice;

            const existingItemIndex = userCart.products.findIndex(
                (p) => p.productVariantStockId.toString() === guestItem.productVariantStockId.toString()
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
        logger.error("[mergeGuestCart] Non-critical error merging guest cart:", err);
    }
};

export default {
    addCart,
    getCart,
    deleteCart,
    updateCartItemQuantity,
    removeCartItem,
    mergeGuestCart,
};
