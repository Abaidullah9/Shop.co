import { ClientSession } from "mongoose";
import Stripe from "stripe";
import productVariantModel, { IProductVariant } from "../../models/productVariant.model";
import productModel from "../../models/product.model";
import couponModel from "../../models/coupon.model";
import paymentModel from "../../models/payment.model";
import orderModel, { IOrder } from "../../models/order.model";
import { OrderStatus, PaymentStatus, OrderPaymentStatus, StatusCode } from "./constants/enum";
import { MESSAGES } from "./constants/messages";
import { AppError } from "./AppError";
import { env } from "../../config/env.config";
import logger from "./logger";

let stripeClient: Stripe | null = null;

export const getStripeClient = (): Stripe => {
    if (!env.STRIPE_SECRET_KEY) {
        throw new AppError("Stripe is not configured on this deployment.", StatusCode.SERVICE_UNAVAILABLE);
    }
    if (!stripeClient) {
        stripeClient = new Stripe(env.STRIPE_SECRET_KEY);
    }
    return stripeClient;
};

export const executeTransaction = async <T>(session: ClientSession, callback: () => Promise<T>): Promise<T> => {
    try {
        return await session.withTransaction(callback);
    } catch (error: unknown) {
        const errMsg = error instanceof Error ? error.message : String(error);
        if (
            errMsg.includes("Transaction numbers are only allowed on a replica set member or mongos") ||
            errMsg.includes("retryable writes")
        ) {
            logger.warn("[executeTransaction] Standalone MongoDB detected — executing without transaction.");
            return await callback();
        }
        throw error;
    }
};

export const STRIPE_REFUND_FEE_RATE = 0;

export const processRefund = async (
    paymentIntentId: string,
    amount?: number
): Promise<Stripe.Response<Stripe.Refund> | null> => {
    try {
        const stripe = getStripeClient();
        const params: Stripe.RefundCreateParams = {
            payment_intent: paymentIntentId,
        };
        if (amount !== undefined) {
            params.amount = amount;
        }
        return await stripe.refunds.create(params);
    } catch (error: unknown) {
        logger.error("Stripe refund failed:", error);
        return null;
    }
};

export const processOrderRefund = async (order: IOrder): Promise<boolean> => {
    if (!order.paymentIntentId || order.paymentStatus !== OrderPaymentStatus.PAID) {
        return false;
    }

    try {
        // Use Math.round to prevent IEEE-754 cent truncation (e.g., 19.99 * 100 = 1998.9999999999998)
        const refundAmount = Math.round(order.total * 100 * (1 - STRIPE_REFUND_FEE_RATE));
        const refund = await processRefund(order.paymentIntentId, refundAmount);

        if (refund) {
            logger.info(`Refunded ${refundAmount} cents for order ${String(order._id)}`);

            await paymentModel.findOneAndUpdate(
                {
                    $or: [
                        { paymentIntentId: order.paymentIntentId },
                        { transactionId: order.paymentIntentId },
                        { orderId: order._id },
                    ],
                },
                { paymentStatus: PaymentStatus.REFUNDED }
            );

            await orderModel.findByIdAndUpdate(order._id, {
                paymentStatus: OrderPaymentStatus.REFUNDED,
            });
            return true;
        }
    } catch (err: unknown) {
        logger.error("Failed to process refund for cancelled/returned order:", err);
    }
    return false;
};

/**
 * Deactivate a variant (and its parent product if no active variants remain)
 * when stock drops to 0. Sets deactivatedDueToStock so manual deactivations
 * are never overridden by the reactivation path.
 */
export const deactivateIfOutOfStock = async (
    variant: IProductVariant,
    session: ClientSession | null
): Promise<void> => {
    if (variant.stockQuantity <= 0) {
        variant.isActive = false;
        variant.deactivatedDueToStock = true;
        await variant.save({ session });

        const activeVariantsCount = await productVariantModel
            .countDocuments({
                productId: variant.productId,
                isActive: true,
                isDeleted: { $ne: true },
            })
            .session(session);

        if (activeVariantsCount === 0) {
            await productModel.findByIdAndUpdate(
                variant.productId,
                { isActive: false, deactivatedDueToStock: true },
                { session }
            );
        }
    }
};

/**
 * Reactivate a variant (and its parent product) if it was previously
 * deactivated due to stock depletion. Manually deactivated items are
 * left untouched because their deactivatedDueToStock flag is false.
 */
export const reactivateIfRestocked = async (
    variant: IProductVariant | null,
    session: ClientSession | null
): Promise<void> => {
    if (variant && variant.deactivatedDueToStock) {
        variant.isActive = true;
        variant.deactivatedDueToStock = false;
        await variant.save({ session });

        const product = await productModel.findById(variant.productId).session(session);
        if (product && product.deactivatedDueToStock) {
            product.isActive = true;
            product.deactivatedDueToStock = false;
            await product.save({ session });
        }
    }
};

export const isInactiveOrderStatus = (status: OrderStatus): boolean => {
    return status === OrderStatus.CANCELLED || status === OrderStatus.RETURNED;
};

export const handleStockTransition = async (
    order: IOrder,
    oldStatus: OrderStatus,
    newStatus: OrderStatus,
    session: ClientSession | null
): Promise<void> => {
    if (oldStatus === newStatus) return;

    const wasInactive = isInactiveOrderStatus(oldStatus);
    const isInactive = isInactiveOrderStatus(newStatus);

    // Guard against double-restock / double-rollback on CANCELLED <-> RETURNED
    if (wasInactive === isInactive) return;

    if (isInactive) {
        // Active -> CANCELLED/RETURNED: Restock + reactivate
        for (const item of order.products) {
            const updatedVariant = await productVariantModel.findByIdAndUpdate(
                item.productVariantStockId,
                { $inc: { stockQuantity: item.quantityOrderedByUser } },
                { session, returnDocument: "after" }
            );
            await reactivateIfRestocked(updatedVariant, session);

            await productModel.findByIdAndUpdate(
                item.productId,
                { $inc: { totalSold: -item.quantityOrderedByUser } },
                { session }
            );
        }

        // Rollback coupon usage
        if (order.coupon?.couponId) {
            const userIdOrUuid = order.userId?.toString() || order.guestUuid;
            const updateDoc: Record<string, unknown> = { $inc: { usedCount: -1 } };
            if (userIdOrUuid) {
                updateDoc.$pull = { usedBy: userIdOrUuid };
            }
            await couponModel.findByIdAndUpdate(order.coupon.couponId, updateDoc, { session });
        }
    } else if (wasInactive) {
        // CANCELLED/RETURNED -> Active: Re-reserve stock, ensure we don't go negative
        for (const item of order.products) {
            const updatedVariant = await productVariantModel.findOneAndUpdate(
                {
                    _id: item.productVariantStockId,
                    stockQuantity: { $gte: item.quantityOrderedByUser },
                },
                { $inc: { stockQuantity: -item.quantityOrderedByUser } },
                { session, returnDocument: "after" }
            );
            if (!updatedVariant) {
                throw new AppError(MESSAGES.INSUFFICIENT_STOCK, StatusCode.BAD_REQUEST);
            }
            await deactivateIfOutOfStock(updatedVariant, session);

            await productModel.findByIdAndUpdate(
                item.productId,
                { $inc: { totalSold: item.quantityOrderedByUser } },
                { session }
            );
        }

        // Re-apply coupon usage
        if (order.coupon?.couponId) {
            const userIdOrUuid = order.userId?.toString() || order.guestUuid;
            const updateDoc: Record<string, unknown> = { $inc: { usedCount: 1 } };
            if (userIdOrUuid) {
                updateDoc.$push = { usedBy: userIdOrUuid };
            }
            await couponModel.findByIdAndUpdate(order.coupon.couponId, updateDoc, { session });
        }
    }
};
