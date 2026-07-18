import orderModel, { IOrder } from "../models/order.model";
import productVariantModel, { IProductVariant } from "../models/productVariant.model";
import cartModel from "../models/cart.model";
import couponModel from "../models/coupon.model";
import saleModel from "../models/sale.model";
import productModel from "../models/product.model";
import paymentModel from "../models/payment.model";
import { CreateOrderDto } from "../utils/dtos/dtos/order.dto";
import { MESSAGES } from "../utils/helper/constants/messages";
import { OrderStatus, CouponType, DiscountType, ApplyOnType, OrderPaymentStatus } from "../utils/helper/constants/enum";
import mongoose, { ClientSession } from "mongoose";
import couponServices from "./coupon.services";

import paymentServices from "./payment.services";
import { PaymentStatus } from "../utils/helper/constants/enum";
import { processOrderRefund, handleStockTransition, deactivateIfOutOfStock } from "../utils/helper/service.helpers";
const addOrder = async (userId: string | undefined, uuid: string | undefined, orderData: CreateOrderDto) => {
    const session = await mongoose.startSession();

    try {
        const result = await session.withTransaction(async () => {
            // 0. Idempotency guard — if caller sent a key and an order already exists, return it
        if (orderData.idempotencyKey) {
            try {
                const existingOrder = await orderModel.findOne({ idempotencyKey: orderData.idempotencyKey, isDeleted: false }).session(session);
                if (existingOrder) return existingOrder;
            } catch (error: unknown) {
                // Ignore query error, let uniqueness index handle it
            }
        }

        const allowedPaymentMethods = ["Stripe", "COD", "Cash on Delivery"];
        if (!allowedPaymentMethods.includes(orderData.paymentMethod)) {
            throw new Error(MESSAGES.INVALID_PAYMENT_METHOD);
        }

        // 1. Fetch Cart (lazy fallback: userId first, then uuid)
        if (!userId && !uuid) throw new Error(MESSAGES.MISSING_CART_IDENTIFIER);

        let cart = userId ? await cartModel.findOne({ userId }).session(session) : null;
        if (!cart && uuid) {
            cart = await cartModel.findOne({ uuid }).session(session);
        }
        if (!cart || cart.products.length === 0) throw new Error(MESSAGES.CART_IS_EMPTY);

        // 2. Fetch Active Sales
        const activeSales = await saleModel.find({
            isActive: true,
            startDate: { $lte: new Date() },
            endDate: { $gte: new Date() }
        }).session(session);

        // 3. Process Cart Items — apply sales, atomically decrement stock in one pass
        let baseSubtotal = 0;
        let totalDiscountFromSales = 0;
        const orderProducts = [];

        for (const item of cart.products) {
            const product = await productModel.findById(item.productId).session(session);
            if (!product || !product.isActive) throw new Error(MESSAGES.PRODUCT_UNAVAILABLE);

            const variant = await productVariantModel.findById(item.productVariantStockId).session(session);
            if (!variant || !variant.isActive) throw new Error(MESSAGES.VARIANT_UNAVAILABLE);

            if (variant.productId.toString() !== product._id.toString()) {
                throw new Error(MESSAGES.VARIANT_MISMATCH);
            }

            let itemPrice = variant.variantPrice; // use fresh price instead of item.variantPrice
            let bestDiscountAmt = 0;

            // Apply Sale Logic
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
                        discountAmt = itemPrice * (sale.discountValue / 100);
                    }
                    if (discountAmt > bestDiscountAmt) bestDiscountAmt = discountAmt;
                }
            }

            // Cap sale discount to not exceed item price
            if (bestDiscountAmt > itemPrice) bestDiscountAmt = itemPrice;
            const finalItemPrice = itemPrice - bestDiscountAmt;

            baseSubtotal += (finalItemPrice * item.quantityOrderedByUser);
            totalDiscountFromSales += (bestDiscountAmt * item.quantityOrderedByUser);

            if (!item.productName || !item.productImage || !item.colorName || !item.sizeName) {
                throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);
            }

            // Atomic stock decrement (merged — no separate step 7)
            const updatedVariant = await productVariantModel.findOneAndUpdate(
                {
                    _id: item.productVariantStockId,
                    stockQuantity: { $gte: item.quantityOrderedByUser }
                },
                { $inc: { stockQuantity: -item.quantityOrderedByUser } },
                { session, new: true }
            );
            if (!updatedVariant) {
                throw new Error(MESSAGES.INSUFFICIENT_STOCK);
            }
            await deactivateIfOutOfStock(updatedVariant, session);

            await productModel.findByIdAndUpdate(
                item.productId,
                { $inc: { totalSold: item.quantityOrderedByUser } },
                { session }
            );

            orderProducts.push({
                productId: item.productId as mongoose.Types.ObjectId,
                productVariantStockId: item.productVariantStockId as mongoose.Types.ObjectId,
                productName: item.productName,
                productImage: item.productImage,
                colorName: item.colorName,
                sizeName: item.sizeName,
                originalPrice: itemPrice,
                saleDiscount: bestDiscountAmt,
                variantPrice: finalItemPrice,
                quantityOrderedByUser: item.quantityOrderedByUser,
                subtotal: finalItemPrice * item.quantityOrderedByUser
            });
        }

        // 4. Apply Coupon Logic
        let totalDiscount = 0;
        let appliedCoupon = null;

        if (orderData.couponCode) {
            const res = await couponServices.validateCoupon(orderData.couponCode, baseSubtotal, session, userId, uuid);
            totalDiscount = res.totalDiscount;
            appliedCoupon = res.coupon;
        }

        // 5. Calculate Final Total (0% tax, $0 shipping)
        const tax = 0;
        const shippingFee = 0;
        const total = baseSubtotal - totalDiscount + tax + shippingFee;

        // 6. Create Order
        const newOrderData: Partial<IOrder> = {
            products: orderProducts,
            subtotal: baseSubtotal,
            discountFromSales: totalDiscountFromSales,
            totalDiscount,
            tax,
            shippingFee,
            total,
            shippingAddress: orderData.shippingAddress,
            paymentMethod: orderData.paymentMethod,
            orderStatus: OrderStatus.PENDING,
            isDeleted: false
        };
        if (orderData.idempotencyKey) {
            newOrderData.idempotencyKey = orderData.idempotencyKey;
        }
        if (appliedCoupon) {
            newOrderData.coupon = {
                couponId: appliedCoupon._id as mongoose.Types.ObjectId,
                couponCode: appliedCoupon.couponCode,
                couponDiscount: totalDiscount
            };
        }
        if (userId) newOrderData.userId = new mongoose.Types.ObjectId(userId);
        else if (uuid) newOrderData.guestUuid = uuid;

        let newOrder;
        newOrder = await orderModel.create([newOrderData], { session });

        // 7. Coupon Increment
        if (appliedCoupon) {
            const usedById = userId || uuid;
            const updateDoc: any = { $inc: { usedCount: 1 } };
            
            const query: any = { _id: appliedCoupon._id };
            
            if (usedById) {
                updateDoc.$push = { usedBy: usedById };
                query.usedBy = { $ne: usedById }; // Atomic check: user hasn't used it yet
            }
            
            if (appliedCoupon.usageLimit) {
                query.usedCount = { $lt: appliedCoupon.usageLimit }; // Atomic check: under limit
            }

            const updatedCoupon = await couponModel.findOneAndUpdate(
                query,
                updateDoc,
                { session, new: true }
            );

            if (!updatedCoupon) {
                throw new Error(MESSAGES.COUPON_LIMIT_REACHED);
            }
        }

        // 8. Wipe Cart
        await cartModel.findByIdAndDelete(cart._id, { session });

        return newOrder[0];
    });

    session.endSession();
    return result;
} catch (error: unknown) {
    session.endSession();
    // If the transaction aborted due to an idempotency duplicate key, fetch and return the order gracefully
    if (error && typeof error === 'object' && 'code' in error && (error as { code: number }).code === 11000 && orderData.idempotencyKey) {
        const existingOrder = await orderModel.findOne({ idempotencyKey: orderData.idempotencyKey, isDeleted: false });
        if (existingOrder) return existingOrder;
    }
    throw error;
}
}

const getAllOrder = async () => {
    const allOrders = await orderModel.find({ isDeleted: false });
    return allOrders;
}

const getOrderById = async (_id: string, isAdminUser: boolean = false, userId?: string, uuid?: string) => {
    const order = await orderModel.findOne({ _id, isDeleted: false });
    if (!order) return null;

    // Ownership check: if requester is not admin, verify they own this order
    if (!isAdminUser) {
        let ownerMatch = false;
        if (userId) ownerMatch = order.userId?.toString() === userId;
        else if (uuid) ownerMatch = order.guestUuid === uuid;
        if (!ownerMatch) throw new Error(MESSAGES.ORDER_NOT_FOUND);
    }

    return order;
}

const getMyOrders = async (userId: string) => {
    if (!userId) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);
    const orders = await orderModel.find({ userId, isDeleted: false }).sort({ createdAt: -1 });
    return orders;
}

const updateOrder = async (_id: string, updateData: Partial<IOrder>) => {
    if (!_id) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);

    const session = await mongoose.startSession();

    const result = await session.withTransaction(async () => {
        const existingOrder = await orderModel.findOne({ _id, isDeleted: false }).session(session);
        if (!existingOrder) throw new Error(MESSAGES.ORDER_NOT_FOUND);

        const previousStatus = existingOrder.orderStatus;
        const newStatus = updateData.orderStatus;

        let shouldRefund = false;
        if (newStatus && previousStatus !== newStatus) {
            await handleStockTransition(existingOrder, previousStatus, newStatus, session);
            if (previousStatus !== OrderStatus.CANCELLED && newStatus === OrderStatus.CANCELLED) {
                shouldRefund = true;
            }
        }

        // Strip sensitive financial fields to prevent arbitrary admin edits
        const safeUpdateData = { ...updateData } as Record<string, unknown>;
        delete safeUpdateData.total;
        delete safeUpdateData.subtotal;
        delete safeUpdateData.totalDiscount;
        delete safeUpdateData.discountFromSales;
        delete safeUpdateData.tax;
        delete safeUpdateData.shippingFee;
        delete safeUpdateData.products;
        delete safeUpdateData.paymentMethod;
        delete safeUpdateData.couponCode;
        delete safeUpdateData.paymentIntentId;
        delete safeUpdateData.paymentStatus;
        delete safeUpdateData.coupon;
        delete safeUpdateData.idempotencyKey;
        delete safeUpdateData.isDeleted;
        delete safeUpdateData.userId;
        delete safeUpdateData.guestUuid;

        const updatedOrder = await orderModel.findByIdAndUpdate(_id, safeUpdateData, { new: true, session });
        return { updatedOrder, shouldRefund };
    });

    session.endSession();
    if (result.shouldRefund && result.updatedOrder) await processOrderRefund(result.updatedOrder);
    return result.updatedOrder;
}

const deleteOrder = async (_id: string) => {
    if (!_id) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);

    const session = await mongoose.startSession();

    const result = await session.withTransaction(async () => {
        const existingOrder = await orderModel.findOne({ _id, isDeleted: false }).session(session);
        if (!existingOrder) throw new Error(MESSAGES.ORDER_NOT_FOUND);

        let shouldRefund = false;
        // Soft delete the order
        // We also need to restore stock if the order wasn't already cancelled
        if (existingOrder.orderStatus !== OrderStatus.CANCELLED) {
            await handleStockTransition(existingOrder, existingOrder.orderStatus, OrderStatus.CANCELLED, session);
            shouldRefund = true;
        }

        const deletedOrder = await orderModel.findByIdAndUpdate(
            _id,
            { isDeleted: true, orderStatus: OrderStatus.CANCELLED },
            { new: true, session }
        );
        return { deletedOrder, shouldRefund };
    });

    session.endSession();
    if (result.shouldRefund && result.deletedOrder) await processOrderRefund(result.deletedOrder);
    return result.deletedOrder;
}

const cancelOrder = async (_id: string, isAdminUser: boolean = false, userId?: string, uuid?: string) => {
    if (!_id) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);

    const session = await mongoose.startSession();

    const result = await session.withTransaction(async () => {
        const existingOrder = await orderModel.findOne({ _id, isDeleted: false }).session(session);
        if (!existingOrder) throw new Error(MESSAGES.ORDER_NOT_FOUND);

        // Ownership check
        if (!isAdminUser) {
            let ownerMatch = false;
            if (userId) ownerMatch = existingOrder.userId?.toString() === userId;
            else if (uuid) ownerMatch = existingOrder.guestUuid === uuid;
            if (!ownerMatch) throw new Error(MESSAGES.ORDER_NOT_FOUND);
        }

        let shouldRefund = false;
        if (existingOrder.orderStatus !== OrderStatus.CANCELLED) {
            await handleStockTransition(existingOrder, existingOrder.orderStatus, OrderStatus.CANCELLED, session);
            shouldRefund = true;

            existingOrder.orderStatus = OrderStatus.CANCELLED;
            await existingOrder.save({ session });
        }

        return { existingOrder, shouldRefund };
    });

    session.endSession();
    if (result.shouldRefund) await processOrderRefund(result.existingOrder);
    return result.existingOrder;
}

const updateStatus = async (_id: string, newStatus: OrderStatus) => {
    if (!_id) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);

    const session = await mongoose.startSession();

    const result = await session.withTransaction(async () => {
        const existingOrder = await orderModel.findOne({ _id, isDeleted: false }).session(session);
        if (!existingOrder) throw new Error(MESSAGES.ORDER_NOT_FOUND);

        let shouldRefund = false;
        if (existingOrder.orderStatus !== newStatus) {
            await handleStockTransition(existingOrder, existingOrder.orderStatus, newStatus, session);
            if (existingOrder.orderStatus !== OrderStatus.CANCELLED && newStatus === OrderStatus.CANCELLED) {
                shouldRefund = true;
            }

            existingOrder.orderStatus = newStatus;
            await existingOrder.save({ session });
        }

        return { existingOrder, shouldRefund };
    });

    session.endSession();
    if (result.shouldRefund) await processOrderRefund(result.existingOrder);
    return result.existingOrder;
}

export default {
    addOrder,
    getAllOrder,
    getOrderById,
    getMyOrders,
    updateOrder,
    deleteOrder,
    cancelOrder,
    updateStatus
}
