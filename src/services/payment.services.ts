import { StatusCode } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import paymentModel from "../models/payment.model";
import orderModel from "../models/order.model";
import cartModel from "../models/cart.model";
import { CreatePaymentDto } from "../utils/dtos/dtos/payment.dto";
import { PaymentStatus, OrderStatus, OrderPaymentStatus } from "../utils/helper/constants/enum";
import { MESSAGES } from "../utils/helper/constants/messages";
import Stripe from "stripe";
import mongoose from "mongoose";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "");

const addPayment = async (paymentData: CreatePaymentDto) => {
    const newPayment = await paymentModel.create(paymentData);
    return newPayment;
}

const getAllPayment = async () => {
    const allPayments = await paymentModel.find();
    return allPayments;
}

const getPaymentById = async (_id: string, userId: string, isAdminUser: boolean, uuid?: string) => {
    const paymentById = await paymentModel.findById(_id).populate('orderId');
    if (!paymentById) throw new AppError(MESSAGES.PAYMENT_NOT_FOUND, StatusCode.NOT_FOUND);
    if (!isAdminUser) {
        const order = paymentById.orderId as unknown as Record<string, unknown>;
        const orderUserId = order?.userId?.toString();
        const orderUuid = order?.guestUuid?.toString();
        
        const isOwner = (userId && orderUserId === userId) || (uuid && orderUuid === uuid);
        if (!isOwner) {
            throw new AppError(MESSAGES.UNAUTHORIZED_PAYMENT_RECORD, StatusCode.BAD_REQUEST);
        }
    }
    return paymentById;
}

const updatePayment = async (_id: string, updateData: Partial<CreatePaymentDto>) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    const updatedPayment = await paymentModel.findByIdAndUpdate(_id, updateData, { returnDocument: 'after' });
    if (!updatedPayment) throw new AppError(MESSAGES.PAYMENT_NOT_FOUND, StatusCode.NOT_FOUND);
    
    return updatedPayment;
}

const deletePayment = async (_id: string) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    const deletedPayment = await paymentModel.findByIdAndDelete(_id);
    if (!deletedPayment) throw new AppError(MESSAGES.PAYMENT_NOT_FOUND, StatusCode.NOT_FOUND);
    
    return deletedPayment;
}

const updateStatus = async (_id: string, paymentStatus: PaymentStatus) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    const updatedPayment = await paymentModel.findByIdAndUpdate(_id, { paymentStatus }, { returnDocument: 'after' });
    if (!updatedPayment) throw new AppError(MESSAGES.PAYMENT_NOT_FOUND, StatusCode.NOT_FOUND);
    
    return updatedPayment;
}

const createCheckoutSession = async (orderId: string, userId?: string, uuid?: string) => {
    const query: Record<string, unknown> = { _id: orderId, isDeleted: false };
    if (userId) query.userId = userId;
    else if (uuid) query.guestUuid = uuid;
    else throw new AppError(MESSAGES.UNAUTHORIZED, StatusCode.BAD_REQUEST);

    const order = await orderModel.findOne(query).populate("products.productId");
    if (!order) throw new AppError(MESSAGES.ORDER_NOT_FOUND_OR_UNAUTHORIZED, StatusCode.NOT_FOUND);

    if (order.orderStatus === OrderStatus.CANCELLED) throw new AppError(MESSAGES.CANNOT_PAY_CANCELLED_ORDER, StatusCode.BAD_REQUEST);
    if (order.orderStatus !== OrderStatus.PENDING) throw new AppError(MESSAGES.ORDER_ALREADY_PROCESSING_PAID, StatusCode.BAD_REQUEST);
    if (order.paymentMethod !== "Stripe") throw new AppError(MESSAGES.ORDER_NOT_STRIPE, StatusCode.BAD_REQUEST);

    const discountFactor = order.subtotal > 0 ? 1 - (order.totalDiscount / order.subtotal) : 1;

    const lineItems = order.products.map((item: Record<string, unknown>) => {
        const product = item.productId as Record<string, unknown>;
        return {
            price_data: {
                currency: "usd",
                product_data: {
                    name: (product?.productName as string) || "Product",
                },
                unit_amount: Math.round(((item.variantPrice as number) * discountFactor) * 100), // Stripe expects cents, discounted by coupon
            },
            quantity: item.quantityOrderedByUser as number,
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
    await paymentModel.deleteMany({ orderId: order._id, paymentStatus: PaymentStatus.PENDING });

    // Create a pending payment record
    await paymentModel.create({
        orderId: order._id,
        transactionId: session.id, // We'll store the session ID here initially
        paymentGateway: "Stripe",
        paymentMethod: "Card",
        paymentStatus: PaymentStatus.PENDING,
        currency: "USD",
        paidAmount: order.total
    });

    return { url: session.url };
}

const verifyCheckoutSession = async (transactionId: string, userId?: string, uuid?: string) => {
    // Intercept COD dummy session IDs generated by frontend
    if (transactionId.startsWith('cod_')) {
        const orderId = transactionId.replace('cod_', '');
        return {
            paymentStatus: PaymentStatus.SUCCESS, // Bypass Stripe check
            orderId: orderId,
            paidAmount: 0 
        };
    }

    const payment = await paymentModel.findOne({ transactionId }).populate('orderId');
    if (!payment) {
        throw new AppError(MESSAGES.PAYMENT_NOT_FOUND, StatusCode.NOT_FOUND);
    }

    // Verify ownership
    const order = payment.orderId as unknown as Record<string, unknown>;
    const orderUserId = order?.userId?.toString();
    const orderUuid = order?.guestUuid?.toString();
    const isOwner = (userId && orderUserId === userId) || (uuid && orderUuid === uuid);
    if (!isOwner) {
        throw new AppError(MESSAGES.UNAUTHORIZED_PAYMENT_RECORD, StatusCode.BAD_REQUEST);
    }

    return {
        paymentStatus: payment.paymentStatus,
        orderId: order?._id?.toString(),
        paidAmount: payment.paidAmount
    };
}

const handleWebhook = async (rawBody: Buffer, signature: string) => {
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET || "";
    let event;

    try {
        event = stripe.webhooks.constructEvent(rawBody, signature, endpointSecret);
    } catch (err: unknown) {
        throw new AppError(`Webhook Error: ${err instanceof Error ? err.message : String(err)}`, StatusCode.BAD_REQUEST);
    }

    if (event.type === "checkout.session.completed") {
        const session = event.data.object as Stripe.Checkout.Session;
        const orderId = session.metadata?.orderId;
        const paymentIntentId = session.payment_intent as string;

        if (orderId) {
            // Atomic check and update to ensure idempotency
            const updatedOrder = await orderModel.findOneAndUpdate(
                { _id: orderId, orderStatus: OrderStatus.PENDING },
                { orderStatus: OrderStatus.PROCESSING, paymentIntentId: paymentIntentId, paymentStatus: OrderPaymentStatus.PAID }
            );

            if (updatedOrder) {
                // Wipe cart on successful payment
                if (updatedOrder.userId) {
                    await cartModel.findOneAndDelete({ userId: updatedOrder.userId });
                } else if (updatedOrder.guestUuid) {
                    await cartModel.findOneAndDelete({ guestUuid: updatedOrder.guestUuid });
                }

                // Update payment record unconditionally so it accurately reflects Stripe's state
                await paymentModel.findOneAndUpdate(
                    { transactionId: session.id },
                    { 
                        paymentStatus: PaymentStatus.SUCCESS,
                        gatewayResponse: session
                    }
                );
            } else {
                console.log(`Webhook idempotency: Order ${orderId} already processed or not pending.`);
                // Could queue for manual review/refund here
            }
        }
    }

    return { received: true };
}

export default {
    addPayment,
    getAllPayment,
    getPaymentById,
    updatePayment,
    deletePayment,
    updateStatus,
    createCheckoutSession,
    verifyCheckoutSession,
    handleWebhook
}

