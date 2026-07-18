import { ClientSession } from "mongoose";
import productVariantModel from "../../models/productVariant.model";
import productModel from "../../models/product.model";
import couponModel from "../../models/coupon.model";
import paymentModel from "../../models/payment.model";
import orderModel from "../../models/order.model";
import { OrderStatus, PaymentStatus, OrderPaymentStatus } from "./constants/enum";
import { MESSAGES } from "./constants/messages";
import Stripe from "stripe";

// Assuming IOrder and IProductVariant are available via models, or typed roughly:
import { IOrder } from "../../models/order.model";
import { IProductVariant } from "../../models/productVariant.model";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string);

export const STRIPE_REFUND_FEE_RATE = 0.03;

export const processRefund = async (paymentIntentId: string, amount?: number): Promise<Stripe.Response<Stripe.Refund> | null> => {
    try {
        const params: Stripe.RefundCreateParams = {
            payment_intent: paymentIntentId,
        };
        if (amount !== undefined) {
            params.amount = amount;
        }
        const refund = await stripe.refunds.create(params);
        return refund;
    } catch (error: unknown) {
        if (error instanceof Error) {
            console.error("Stripe refund failed:", error.message);
        }
        return null;
    }
}

export const processOrderRefund = async (order: IOrder) => {
    if (order.paymentIntentId && order.paymentStatus === OrderPaymentStatus.PAID) {
        try {
            // Deduct processing fee
            const refundAmount = Math.floor(order.total * 100 * (1 - STRIPE_REFUND_FEE_RATE));
            const refund = await processRefund(order.paymentIntentId, refundAmount);
            
            if (refund) {
                console.log(`Refunded ${refundAmount} cents for order ${String((order as unknown as Record<string, unknown>)._id)}`);
                
                // Update payment record to REFUNDED using correct enum
                await paymentModel.findOneAndUpdate(
                    { transactionId: order.paymentIntentId },
                    { paymentStatus: PaymentStatus.REFUNDED }
                );
                
                await orderModel.findByIdAndUpdate(
                    order._id,
                    { paymentStatus: OrderPaymentStatus.REFUNDED }
                );
            }
        } catch (err: unknown) {
            if (err instanceof Error) {
                console.error("Failed to process refund for cancelled order:", err.message);
            }
        }
    }
};

/**
 * Deactivate a variant (and its parent product if no active variants remain)
 * when stock drops to 0. Sets deactivatedDueToStock so manual deactivations
 * are never overridden by the reactivation path.
 */
export const deactivateIfOutOfStock = async (variant: IProductVariant, session: ClientSession | null) => {
    if (variant.stockQuantity <= 0) {
        variant.isActive = false;
        variant.deactivatedDueToStock = true;
        await variant.save({ session });

        const activeVariantsCount = await productVariantModel.countDocuments({
            productId: variant.productId,
            isActive: true
        }).session(session);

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
export const reactivateIfRestocked = async (variant: IProductVariant | null, session: ClientSession | null) => {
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

export const handleStockTransition = async (
    order: IOrder,
    oldStatus: OrderStatus,
    newStatus: OrderStatus,
    session: ClientSession | null
) => {
    if (oldStatus === newStatus) return;

    if (newStatus === OrderStatus.CANCELLED) {
        // Restock + reactivate
        for (const item of order.products) {
            const updatedVariant = await productVariantModel.findByIdAndUpdate(
                item.productVariantStockId,
                { $inc: { stockQuantity: item.quantityOrderedByUser } },
                { session, new: true }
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
            
            await couponModel.findByIdAndUpdate(
                order.coupon.couponId,
                updateDoc,
                { session }
            );
        }
    } else if (oldStatus === OrderStatus.CANCELLED) {
        // Re-reserve stock, ensure we don't go negative
        for (const item of order.products) {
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
        }

        // Re-apply coupon usage
        if (order.coupon?.couponId) {
            const userIdOrUuid = order.userId?.toString() || order.guestUuid;
            const updateDoc: Record<string, unknown> = { $inc: { usedCount: 1 } };
            
            if (userIdOrUuid) {
                updateDoc.$push = { usedBy: userIdOrUuid };
            }
            
            await couponModel.findByIdAndUpdate(
                order.coupon.couponId,
                updateDoc,
                { session }
            );
        }
    }
};
