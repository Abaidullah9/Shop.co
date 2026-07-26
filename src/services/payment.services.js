"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const enum_1 = require("../utils/helper/constants/enum");
const AppError_1 = require("../utils/helper/AppError");
const payment_model_1 = __importDefault(require("../models/payment.model"));
const order_model_1 = __importDefault(require("../models/order.model"));
const cart_model_1 = __importDefault(require("../models/cart.model"));
const enum_2 = require("../utils/helper/constants/enum");
const messages_1 = require("../utils/helper/constants/messages");
const stripe_1 = __importDefault(require("stripe"));
const stripe = new stripe_1.default(process.env.STRIPE_SECRET_KEY || "");
const addPayment = async (paymentData) => {
    const newPayment = await payment_model_1.default.create(paymentData);
    return newPayment;
};
const getAllPayment = async () => {
    const allPayments = await payment_model_1.default.find();
    return allPayments;
};
const getPaymentById = async (_id, userId, isAdminUser, uuid) => {
    const paymentById = await payment_model_1.default.findById(_id).populate('orderId');
    if (!paymentById)
        throw new AppError_1.AppError(messages_1.MESSAGES.PAYMENT_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    if (!isAdminUser) {
        const order = paymentById.orderId;
        const orderUserId = order?.userId?.toString();
        const orderUuid = order?.guestUuid?.toString();
        const isOwner = (userId && orderUserId === userId) || (uuid && orderUuid === uuid);
        if (!isOwner) {
            throw new AppError_1.AppError(messages_1.MESSAGES.UNAUTHORIZED_PAYMENT_RECORD, enum_1.StatusCode.BAD_REQUEST);
        }
    }
    return paymentById;
};
const updatePayment = async (_id, updateData) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const updatedPayment = await payment_model_1.default.findByIdAndUpdate(_id, updateData, { returnDocument: 'after' });
    if (!updatedPayment)
        throw new AppError_1.AppError(messages_1.MESSAGES.PAYMENT_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return updatedPayment;
};
const deletePayment = async (_id) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const deletedPayment = await payment_model_1.default.findByIdAndDelete(_id);
    if (!deletedPayment)
        throw new AppError_1.AppError(messages_1.MESSAGES.PAYMENT_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return deletedPayment;
};
const updateStatus = async (_id, paymentStatus) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const updatedPayment = await payment_model_1.default.findByIdAndUpdate(_id, { paymentStatus }, { returnDocument: 'after' });
    if (!updatedPayment)
        throw new AppError_1.AppError(messages_1.MESSAGES.PAYMENT_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return updatedPayment;
};
const createCheckoutSession = async (orderId, userId, uuid) => {
    const query = { _id: orderId, isDeleted: false };
    if (userId)
        query.userId = userId;
    else if (uuid)
        query.guestUuid = uuid;
    else
        throw new AppError_1.AppError(messages_1.MESSAGES.UNAUTHORIZED, enum_1.StatusCode.BAD_REQUEST);
    const order = await order_model_1.default.findOne(query).populate("products.productId");
    if (!order)
        throw new AppError_1.AppError(messages_1.MESSAGES.ORDER_NOT_FOUND_OR_UNAUTHORIZED, enum_1.StatusCode.NOT_FOUND);
    if (order.orderStatus === enum_2.OrderStatus.CANCELLED)
        throw new AppError_1.AppError(messages_1.MESSAGES.CANNOT_PAY_CANCELLED_ORDER, enum_1.StatusCode.BAD_REQUEST);
    if (order.orderStatus !== enum_2.OrderStatus.PENDING)
        throw new AppError_1.AppError(messages_1.MESSAGES.ORDER_ALREADY_PROCESSING_PAID, enum_1.StatusCode.BAD_REQUEST);
    if (order.paymentMethod !== "Stripe")
        throw new AppError_1.AppError(messages_1.MESSAGES.ORDER_NOT_STRIPE, enum_1.StatusCode.BAD_REQUEST);
    const discountFactor = order.subtotal > 0 ? 1 - (order.totalDiscount / order.subtotal) : 1;
    const lineItems = order.products.map((item) => {
        const product = item.productId;
        return {
            price_data: {
                currency: "usd",
                product_data: {
                    name: product?.productName || "Product",
                },
                unit_amount: Math.round((item.variantPrice * discountFactor) * 100), // Stripe expects cents, discounted by coupon
            },
            quantity: item.quantityOrderedByUser,
        };
    });
    const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        mode: "payment",
        line_items: lineItems,
        success_url: `${process.env.FRONTEND_URL || "http://localhost:5173"}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${process.env.FRONTEND_URL || "http://localhost:5173"}/checkout/cancel?order_id=${order._id}`,
        metadata: {
            orderId: order._id.toString(),
            userId: userId ? userId.toString() : uuid ? uuid.toString() : "guest"
        }
    });
    // Prevent duplicate pending payment records
    await payment_model_1.default.deleteMany({ orderId: order._id, paymentStatus: enum_2.PaymentStatus.PENDING });
    // Create a pending payment record
    await payment_model_1.default.create({
        orderId: order._id,
        transactionId: session.id, // We'll store the session ID here initially
        paymentGateway: "Stripe",
        paymentMethod: "Card",
        paymentStatus: enum_2.PaymentStatus.PENDING,
        currency: "USD",
        paidAmount: order.total
    });
    return { url: session.url };
};
const verifyCheckoutSession = async (transactionId, userId, uuid) => {
    // Intercept COD dummy session IDs generated by frontend
    if (transactionId.startsWith('cod_')) {
        const orderId = transactionId.replace('cod_', '');
        return {
            paymentStatus: enum_2.PaymentStatus.SUCCESS, // Bypass Stripe check
            orderId: orderId,
            paidAmount: 0
        };
    }
    const payment = await payment_model_1.default.findOne({ transactionId }).populate('orderId');
    if (!payment) {
        throw new AppError_1.AppError(messages_1.MESSAGES.PAYMENT_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    }
    // Verify ownership
    const order = payment.orderId;
    const orderUserId = order?.userId?.toString();
    const orderUuid = order?.guestUuid?.toString();
    const isOwner = (userId && orderUserId === userId) || (uuid && orderUuid === uuid);
    if (!isOwner) {
        throw new AppError_1.AppError(messages_1.MESSAGES.UNAUTHORIZED_PAYMENT_RECORD, enum_1.StatusCode.BAD_REQUEST);
    }
    return {
        paymentStatus: payment.paymentStatus,
        orderId: order?._id?.toString(),
        paidAmount: payment.paidAmount
    };
};
const handleWebhook = async (rawBody, signature) => {
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET || "";
    let event;
    try {
        event = stripe.webhooks.constructEvent(rawBody, signature, endpointSecret);
    }
    catch (err) {
        throw new AppError_1.AppError(`Webhook Error: ${err instanceof Error ? err.message : String(err)}`, enum_1.StatusCode.BAD_REQUEST);
    }
    if (event.type === "checkout.session.completed") {
        const session = event.data.object;
        const orderId = session.metadata?.orderId;
        const paymentIntentId = session.payment_intent;
        if (orderId) {
            // Atomic check and update to ensure idempotency
            const updatedOrder = await order_model_1.default.findOneAndUpdate({ _id: orderId, orderStatus: enum_2.OrderStatus.PENDING }, { orderStatus: enum_2.OrderStatus.PROCESSING, paymentIntentId: paymentIntentId, paymentStatus: enum_2.OrderPaymentStatus.PAID });
            if (updatedOrder) {
                // Wipe cart on successful payment
                if (updatedOrder.userId) {
                    await cart_model_1.default.findOneAndDelete({ userId: updatedOrder.userId });
                }
                else if (updatedOrder.guestUuid) {
                    await cart_model_1.default.findOneAndDelete({ guestUuid: updatedOrder.guestUuid });
                }
                // Update payment record unconditionally so it accurately reflects Stripe's state
                await payment_model_1.default.findOneAndUpdate({ transactionId: session.id }, {
                    paymentStatus: enum_2.PaymentStatus.SUCCESS,
                    gatewayResponse: session
                });
            }
            else {
                console.log(`Webhook idempotency: Order ${orderId} already processed or not pending.`);
                // Could queue for manual review/refund here
            }
        }
    }
    return { received: true };
};
exports.default = {
    addPayment,
    getAllPayment,
    getPaymentById,
    updatePayment,
    deletePayment,
    updateStatus,
    createCheckoutSession,
    verifyCheckoutSession,
    handleWebhook
};
//# sourceMappingURL=payment.services.js.map