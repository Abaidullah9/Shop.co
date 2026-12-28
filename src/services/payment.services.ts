import Stripe from "stripe";
import { StatusCode, PaymentStatus, OrderStatus, OrderPaymentStatus } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import paymentModel from "../models/payment.model";
import orderModel from "../models/order.model";
import cartModel from "../models/cart.model";
import { CreatePaymentDto } from "../utils/dtos/payment.dto";
import { MESSAGES } from "../utils/helper/constants/messages";
import { getStripeClient } from "../utils/helper/service.helpers";
import { extractIdString, parsePagination, validateObjectId } from "../utils/helper/helper.functions";
import { env } from "../config/env.config";
import logger from "../utils/helper/logger";

const addPayment = async (paymentData: CreatePaymentDto) => {
    return paymentModel.create(paymentData);
};

const getAllPayment = async (query: { page?: string; limit?: string } = {}) => {
    if (query.page || query.limit) {
        const { page, limit, skip } = parsePagination(query.page, query.limit, 20, 100);
        const [totalItems, payments] = await Promise.all([
            paymentModel.countDocuments(),
            paymentModel.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
        ]);
        return {
            totalItems,
            totalPages: Math.ceil(totalItems / limit),
            currentPage: page,
            limit,
            payments,
        };
    }
    return paymentModel.find().sort({ createdAt: -1 });
};

const getPaymentById = async (_id: string, userId: string, isAdminUser: boolean, uuid?: string) => {
    validateObjectId(_id, "payment ID");
    const paymentById = await paymentModel.findById(_id).populate("orderId");
    if (!paymentById) throw new AppError(MESSAGES.PAYMENT_NOT_FOUND, StatusCode.NOT_FOUND);

    if (!isAdminUser) {
        const order = paymentById.orderId as unknown as Record<string, unknown>;
        const orderUserId = extractIdString(order?.userId);
        const orderUuid = order?.guestUuid ? String(order.guestUuid) : "";

        const isOwner = Boolean((userId && orderUserId === userId) || (uuid && orderUuid === uuid));
        if (!isOwner) {
            throw new AppError(MESSAGES.UNAUTHORIZED_PAYMENT_RECORD, StatusCode.FORBIDDEN);
        }
    }
    return paymentById;
};

const updatePayment = async (_id: string, updateData: Partial<CreatePaymentDto>) => {
    validateObjectId(_id, "payment ID");
    const updatedPayment = await paymentModel.findByIdAndUpdate(_id, updateData, {
        returnDocument: "after",
        runValidators: true,
    });
    if (!updatedPayment) throw new AppError(MESSAGES.PAYMENT_NOT_FOUND, StatusCode.NOT_FOUND);
    return updatedPayment;
};

const deletePayment = async (_id: string) => {
    validateObjectId(_id, "payment ID");
    const deletedPayment = await paymentModel.findByIdAndDelete(_id);
    if (!deletedPayment) throw new AppError(MESSAGES.PAYMENT_NOT_FOUND, StatusCode.NOT_FOUND);
    return deletedPayment;
};

const updateStatus = async (_id: string, paymentStatus: PaymentStatus) => {
    validateObjectId(_id, "payment ID");
    const updatedPayment = await paymentModel.findByIdAndUpdate(
        _id,
        { paymentStatus },
        { returnDocument: "after", runValidators: true }
    );
    if (!updatedPayment) throw new AppError(MESSAGES.PAYMENT_NOT_FOUND, StatusCode.NOT_FOUND);
    return updatedPayment;
};

const createCheckoutSession = async (orderId: string, userId?: string, uuid?: string) => {
    validateObjectId(orderId, "order ID");

    const query: Record<string, unknown> = { _id: orderId, isDeleted: false };
    if (userId) query.userId = userId;
    else if (uuid) query.guestUuid = uuid;
    else throw new AppError(MESSAGES.UNAUTHORIZED, StatusCode.UNAUTHORIZED);

    const order = await orderModel.findOne(query).populate("products.productId");
    if (!order) throw new AppError(MESSAGES.ORDER_NOT_FOUND_OR_UNAUTHORIZED, StatusCode.NOT_FOUND);

    if (order.orderStatus === OrderStatus.CANCELLED) {
        throw new AppError(MESSAGES.CANNOT_PAY_CANCELLED_ORDER, StatusCode.BAD_REQUEST);
    }
    if (order.orderStatus !== OrderStatus.PENDING) {
        throw new AppError(MESSAGES.ORDER_ALREADY_PROCESSING_PAID, StatusCode.BAD_REQUEST);
    }
    if (order.paymentMethod !== "Stripe") {
        throw new AppError(MESSAGES.ORDER_NOT_STRIPE, StatusCode.BAD_REQUEST);
    }
    if (order.total <= 0) {
        throw new AppError("Order total must be greater than zero for Stripe checkout.", StatusCode.BAD_REQUEST);
    }

    const discountFactor = order.subtotal > 0 ? Math.max(0, 1 - order.totalDiscount / order.subtotal) : 1;

    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = order.products.map((item) => {
        const product = item.productId as unknown as Record<string, unknown>;
        const unitAmount = Math.max(1, Math.round(item.variantPrice * discountFactor * 100));
        return {
            price_data: {
                currency: "usd",
                product_data: {
                    name: (product?.productName as string) || item.productName || "Product",
                },
                unit_amount: unitAmount,
            },
            quantity: item.quantityOrderedByUser,
        };
    });

    const stripe = getStripeClient();
    const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        mode: "payment",
        line_items: lineItems,
        success_url: `${env.FRONTEND_URL}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${env.FRONTEND_URL}/checkout/cancel?order_id=${String(order._id)}`,
        metadata: {
            orderId: String(order._id),
            userId: userId ? String(userId) : uuid ? String(uuid) : "guest",
        },
    });

    await paymentModel.deleteMany({ orderId: order._id, paymentStatus: PaymentStatus.PENDING });

    await paymentModel.create({
        orderId: order._id,
        transactionId: session.id,
        paymentGateway: "Stripe",
        paymentMethod: "Card",
        paymentStatus: PaymentStatus.PENDING,
        currency: "USD",
        paidAmount: order.total,
    });

    return { url: session.url };
};

const verifyCheckoutSession = async (transactionId: string, userId?: string, uuid?: string) => {
    // Handle COD order confirmation with actual DB + ownership verification
    if (transactionId.startsWith("cod_")) {
        const orderId = transactionId.slice(4);
        validateObjectId(orderId, "order ID");

        const order = await orderModel.findOne({ _id: orderId, isDeleted: false });
        if (!order) {
            throw new AppError(MESSAGES.ORDER_NOT_FOUND, StatusCode.NOT_FOUND);
        }

        const isOwner = Boolean(
            (userId && order.userId?.toString() === userId) || (uuid && order.guestUuid === uuid)
        );
        if (!isOwner) {
            throw new AppError(MESSAGES.UNAUTHORIZED_PAYMENT_RECORD, StatusCode.FORBIDDEN);
        }

        return {
            paymentStatus: PaymentStatus.SUCCESS,
            paymentMethod: order.paymentMethod,
            orderId: String(order._id),
            paidAmount: order.total,
        };
    }

    const payment = await paymentModel.findOne({ transactionId }).populate("orderId");
    if (!payment) {
        throw new AppError(MESSAGES.PAYMENT_NOT_FOUND, StatusCode.NOT_FOUND);
    }

    const order = payment.orderId as unknown as Record<string, unknown>;
    const orderUserId = extractIdString(order?.userId);
    const orderUuid = order?.guestUuid ? String(order.guestUuid) : "";
    const isOwner = Boolean((userId && orderUserId === userId) || (uuid && orderUuid === uuid));
    if (!isOwner) {
        throw new AppError(MESSAGES.UNAUTHORIZED_PAYMENT_RECORD, StatusCode.FORBIDDEN);
    }

    return {
        paymentStatus: payment.paymentStatus,
        paymentMethod: "Stripe",
        orderId: extractIdString(order?._id),
        paidAmount: payment.paidAmount,
    };
};

const handleWebhook = async (rawBody: Buffer, signature: string) => {
    if (!env.STRIPE_WEBHOOK_SECRET) {
        throw new AppError("Stripe webhook is not configured on this deployment.", StatusCode.SERVICE_UNAVAILABLE);
    }
    const stripe = getStripeClient();
    let event: Stripe.Event;

    try {
        event = stripe.webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
    } catch (err: unknown) {
        throw new AppError(
            `Webhook Error: ${err instanceof Error ? err.message : String(err)}`,
            StatusCode.BAD_REQUEST
        );
    }

    if (event.type === "checkout.session.completed") {
        const session = event.data.object as Stripe.Checkout.Session;
        const orderId = session.metadata?.orderId;
        const paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : undefined;

        if (session.payment_status !== "paid") {
            logger.warn(`Webhook checkout.session.completed received with status=${session.payment_status} for order ${orderId}`);
            return { received: true };
        }

        if (orderId) {
            const updatedOrder = await orderModel.findOneAndUpdate(
                { _id: orderId, orderStatus: OrderStatus.PENDING },
                {
                    orderStatus: OrderStatus.PROCESSING,
                    paymentIntentId,
                    paymentStatus: OrderPaymentStatus.PAID,
                },
                { returnDocument: "after" }
            );

            if (updatedOrder) {
                // Wipe user or guest cart (note: cartSchema uses `uuid`, NOT `guestUuid`)
                if (updatedOrder.userId) {
                    await cartModel.findOneAndDelete({ userId: updatedOrder.userId });
                } else if (updatedOrder.guestUuid) {
                    await cartModel.findOneAndDelete({ uuid: updatedOrder.guestUuid });
                }

                await paymentModel.findOneAndUpdate(
                    { transactionId: session.id },
                    {
                        paymentStatus: PaymentStatus.SUCCESS,
                        paymentIntentId,
                        gatewayResponse: session as unknown as Record<string, unknown>,
                    }
                );
            } else {
                logger.warn(`Webhook idempotency: Order ${orderId} already processed or not pending.`);
            }
        }
    } else if (event.type === "checkout.session.expired") {
        const session = event.data.object as Stripe.Checkout.Session;
        await paymentModel.findOneAndUpdate(
            { transactionId: session.id, paymentStatus: PaymentStatus.PENDING },
            { paymentStatus: PaymentStatus.FAILED }
        );
    } else if (event.type === "payment_intent.payment_failed") {
        const intent = event.data.object as Stripe.PaymentIntent;
        await paymentModel.findOneAndUpdate(
            { paymentIntentId: intent.id, paymentStatus: PaymentStatus.PENDING },
            { paymentStatus: PaymentStatus.FAILED }
        );
    }

    return { received: true };
};

export default {
    addPayment,
    getAllPayment,
    getPaymentById,
    updatePayment,
    deletePayment,
    updateStatus,
    createCheckoutSession,
    verifyCheckoutSession,
    handleWebhook,
};
