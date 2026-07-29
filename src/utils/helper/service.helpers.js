"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleStockTransition = exports.reactivateIfRestocked = exports.deactivateIfOutOfStock = exports.processOrderRefund = exports.processRefund = exports.STRIPE_REFUND_FEE_RATE = exports.executeTransaction = void 0;
const productVariant_model_1 = __importDefault(require("../../models/productVariant.model"));
const product_model_1 = __importDefault(require("../../models/product.model"));
const coupon_model_1 = __importDefault(require("../../models/coupon.model"));
const payment_model_1 = __importDefault(require("../../models/payment.model"));
const order_model_1 = __importDefault(require("../../models/order.model"));
const enum_1 = require("./constants/enum");
const messages_1 = require("./constants/messages");
const stripe_1 = __importDefault(require("stripe"));
const executeTransaction = async (session, callback) => {
    try {
        return await session.withTransaction(callback);
    }
    catch (error) {
        const errMsg = error instanceof Error ? error.message : String(error);
        if (errMsg.includes('Transaction numbers are only allowed on a replica set member or mongos') ||
            errMsg.includes('retryable writes')) {
            console.error("[executeTransaction] Standalone MongoDB detected — executing without transaction.");
            return await callback();
        }
        throw error;
    }
};
exports.executeTransaction = executeTransaction;
exports.STRIPE_REFUND_FEE_RATE = 0; // Removed arbitrary 3% refund fee
const processRefund = async (paymentIntentId, amount) => {
    try {
        const stripe = new stripe_1.default(process.env.STRIPE_SECRET_KEY);
        const params = {
            payment_intent: paymentIntentId,
        };
        if (amount !== undefined) {
            params.amount = amount;
        }
        const refund = await stripe.refunds.create(params);
        return refund;
    }
    catch (error) {
        if (error instanceof Error) {
            console.error("Stripe refund failed:", error.message);
        }
        return null;
    }
};
exports.processRefund = processRefund;
const processOrderRefund = async (order) => {
    if (order.paymentIntentId && order.paymentStatus === enum_1.OrderPaymentStatus.PAID) {
        try {
            // Refund full amount
            const refundAmount = Math.floor(order.total * 100 * (1 - exports.STRIPE_REFUND_FEE_RATE));
            const refund = await (0, exports.processRefund)(order.paymentIntentId, refundAmount);
            if (refund) {
                console.log(`Refunded ${refundAmount} cents for order ${String(order._id)}`);
                // Update payment record to REFUNDED using correct enum
                await payment_model_1.default.findOneAndUpdate({ transactionId: order.paymentIntentId }, { paymentStatus: enum_1.PaymentStatus.REFUNDED });
                await order_model_1.default.findByIdAndUpdate(order._id, { paymentStatus: enum_1.OrderPaymentStatus.REFUNDED });
            }
        }
        catch (err) {
            if (err instanceof Error) {
                console.error("Failed to process refund for cancelled order:", err.message);
            }
        }
    }
};
exports.processOrderRefund = processOrderRefund;
/**
 * Deactivate a variant (and its parent product if no active variants remain)
 * when stock drops to 0. Sets deactivatedDueToStock so manual deactivations
 * are never overridden by the reactivation path.
 */
const deactivateIfOutOfStock = async (variant, session) => {
    if (variant.stockQuantity <= 0) {
        variant.isActive = false;
        variant.deactivatedDueToStock = true;
        await variant.save({ session });
        const activeVariantsCount = await productVariant_model_1.default.countDocuments({
            productId: variant.productId,
            isActive: true
        }).session(session);
        if (activeVariantsCount === 0) {
            await product_model_1.default.findByIdAndUpdate(variant.productId, { isActive: false, deactivatedDueToStock: true }, { session });
        }
    }
};
exports.deactivateIfOutOfStock = deactivateIfOutOfStock;
/**
 * Reactivate a variant (and its parent product) if it was previously
 * deactivated due to stock depletion. Manually deactivated items are
 * left untouched because their deactivatedDueToStock flag is false.
 */
const reactivateIfRestocked = async (variant, session) => {
    if (variant && variant.deactivatedDueToStock) {
        variant.isActive = true;
        variant.deactivatedDueToStock = false;
        await variant.save({ session });
        const product = await product_model_1.default.findById(variant.productId).session(session);
        if (product && product.deactivatedDueToStock) {
            product.isActive = true;
            product.deactivatedDueToStock = false;
            await product.save({ session });
        }
    }
};
exports.reactivateIfRestocked = reactivateIfRestocked;
const handleStockTransition = async (order, oldStatus, newStatus, session) => {
    if (oldStatus === newStatus)
        return;
    if (newStatus === enum_1.OrderStatus.CANCELLED || newStatus === enum_1.OrderStatus.RETURNED) {
        // Restock + reactivate
        for (const item of order.products) {
            const updatedVariant = await productVariant_model_1.default.findByIdAndUpdate(item.productVariantStockId, { $inc: { stockQuantity: item.quantityOrderedByUser } }, { session, returnDocument: 'after' });
            await (0, exports.reactivateIfRestocked)(updatedVariant, session);
            await product_model_1.default.findByIdAndUpdate(item.productId, { $inc: { totalSold: -item.quantityOrderedByUser } }, { session });
        }
        // Rollback coupon usage
        if (order.coupon?.couponId) {
            const userIdOrUuid = order.userId?.toString() || order.guestUuid;
            const updateDoc = { $inc: { usedCount: -1 } };
            if (userIdOrUuid) {
                updateDoc.$pull = { usedBy: userIdOrUuid };
            }
            await coupon_model_1.default.findByIdAndUpdate(order.coupon.couponId, updateDoc, { session });
        }
    }
    else if (oldStatus === enum_1.OrderStatus.CANCELLED || oldStatus === enum_1.OrderStatus.RETURNED) {
        // Re-reserve stock, ensure we don't go negative
        for (const item of order.products) {
            const updatedVariant = await productVariant_model_1.default.findOneAndUpdate({
                _id: item.productVariantStockId,
                stockQuantity: { $gte: item.quantityOrderedByUser }
            }, { $inc: { stockQuantity: -item.quantityOrderedByUser } }, { session, returnDocument: 'after' });
            if (!updatedVariant) {
                throw new Error(messages_1.MESSAGES.INSUFFICIENT_STOCK);
            }
            await (0, exports.deactivateIfOutOfStock)(updatedVariant, session);
            await product_model_1.default.findByIdAndUpdate(item.productId, { $inc: { totalSold: item.quantityOrderedByUser } }, { session });
        }
        // Re-apply coupon usage
        if (order.coupon?.couponId) {
            const userIdOrUuid = order.userId?.toString() || order.guestUuid;
            const updateDoc = { $inc: { usedCount: 1 } };
            if (userIdOrUuid) {
                updateDoc.$push = { usedBy: userIdOrUuid };
            }
            await coupon_model_1.default.findByIdAndUpdate(order.coupon.couponId, updateDoc, { session });
        }
    }
};
exports.handleStockTransition = handleStockTransition;
//# sourceMappingURL=service.helpers.js.map