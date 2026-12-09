import mongoose from "mongoose";
import orderModel, { IOrder } from "../models/order.model";
import productVariantModel from "../models/productVariant.model";
import cartModel from "../models/cart.model";
import couponModel from "../models/coupon.model";
import saleModel from "../models/sale.model";
import productModel from "../models/product.model";
import userModel from "../models/user.model";
import paymentModel from "../models/payment.model";
import { CreateOrderDto } from "../utils/dtos/order.dto";
import { MESSAGES } from "../utils/helper/constants/messages";
import { OrderStatus, OrderPaymentStatus, PaymentStatus, StatusCode } from "../utils/helper/constants/enum";
import couponServices from "./coupon.services";
import { sendOrderConfirmation } from "../utils/helper/email.services";
import { AppError } from "../utils/helper/AppError";
import {
    executeTransaction,
    processOrderRefund,
    handleStockTransition,
    deactivateIfOutOfStock,
    isInactiveOrderStatus,
} from "../utils/helper/service.helpers";
import {
    calculateBestSaleDiscount,
    extractIdString,
    parsePagination,
    validateObjectId,
} from "../utils/helper/helper.functions";
import logger from "../utils/helper/logger";
import {
    COD_PAYMENT_TRANSITIONS,
    ORDER_TRANSITIONS,
    isCodPaymentMethod,
    type OrderPaymentStatus as SharedOrderPaymentStatus,
    type OrderStatus as SharedOrderStatus,
} from "../../shared/src/types";

const mapOrderPaymentStatusToPaymentRecordStatus = (status: OrderPaymentStatus): PaymentStatus => {
    switch (status) {
        case OrderPaymentStatus.PAID:
            return PaymentStatus.SUCCESS;
        case OrderPaymentStatus.FAILED:
            return PaymentStatus.FAILED;
        case OrderPaymentStatus.REFUNDED:
            return PaymentStatus.REFUNDED;
        default:
            return PaymentStatus.PENDING;
    }
};

const syncCodPaymentRecord = async (
    order: IOrder,
    newPaymentStatus: OrderPaymentStatus,
    session: mongoose.ClientSession
) => {
    const mappedStatus = mapOrderPaymentStatusToPaymentRecordStatus(newPaymentStatus);
    const codTransactionId = `cod_${String(order._id)}`;

    await paymentModel.findOneAndUpdate(
        { orderId: order._id },
        {
            $set: {
                paymentStatus: mappedStatus,
                paymentDate: new Date(),
            },
            $setOnInsert: {
                orderId: order._id,
                transactionId: codTransactionId,
                paymentGateway: "COD",
                paymentMethod: order.paymentMethod || "COD",
                currency: "USD",
                paidAmount: order.total,
            },
        },
        { upsert: true, session }
    );
};

const validateCodPaymentStatusChange = (
    existingOrder: IOrder,
    newPaymentStatus: OrderPaymentStatus,
    effectiveOrderStatus: OrderStatus
) => {
    if (!isCodPaymentMethod(existingOrder.paymentMethod)) {
        throw new AppError(
            "Manual payment status updates are only allowed for Cash on Delivery (COD) orders. Online payments are updated automatically by Stripe.",
            StatusCode.BAD_REQUEST
        );
    }

    if (
        newPaymentStatus === OrderPaymentStatus.PAID &&
        isInactiveOrderStatus(effectiveOrderStatus)
    ) {
        throw new AppError(
            `Cannot mark a ${effectiveOrderStatus} order as paid.`,
            StatusCode.BAD_REQUEST
        );
    }

    const currentPaymentStatus = (existingOrder.paymentStatus || OrderPaymentStatus.PENDING) as SharedOrderPaymentStatus;
    if (currentPaymentStatus !== newPaymentStatus) {
        const allowedNext = COD_PAYMENT_TRANSITIONS[currentPaymentStatus] || [];
        if (!allowedNext.includes(newPaymentStatus as SharedOrderPaymentStatus)) {
            throw new AppError(
                `Illegal payment status transition from ${currentPaymentStatus} to ${newPaymentStatus}.`,
                StatusCode.BAD_REQUEST
            );
        }
    }
};

const addOrder = async (userId: string | undefined, uuid: string | undefined, orderData: CreateOrderDto) => {
    const session = await mongoose.startSession();
    const ownerScope = userId ? { userId } : { guestUuid: uuid };

    try {
        const result = await executeTransaction(session, async () => {
            // 0. Scoped Idempotency guard (scoped to userId/guestUuid to prevent cross-user IDOR)
            if (orderData.idempotencyKey && (userId || uuid)) {
                const existingOrder = await orderModel
                    .findOne({ idempotencyKey: orderData.idempotencyKey, ...ownerScope, isDeleted: false })
                    .session(session);
                if (existingOrder) return existingOrder;
            }

            const allowedPaymentMethods = ["Stripe", "COD", "Cash on Delivery"];
            if (!allowedPaymentMethods.includes(orderData.paymentMethod)) {
                throw new AppError(MESSAGES.INVALID_PAYMENT_METHOD, StatusCode.BAD_REQUEST);
            }

            // 1. Fetch Cart
            if (!userId && !uuid) throw new AppError(MESSAGES.MISSING_CART_IDENTIFIER, StatusCode.BAD_REQUEST);

            let cart = userId ? await cartModel.findOne({ userId }).session(session) : null;
            if (!cart && uuid) {
                cart = await cartModel.findOne({ uuid }).session(session);
            }
            if (!cart || cart.products.length === 0) {
                throw new AppError(MESSAGES.CART_IS_EMPTY, StatusCode.BAD_REQUEST);
            }

            // 2. Fetch Active Sales
            const now = new Date();
            const activeSales = await saleModel
                .find({
                    isActive: true,
                    startDate: { $lte: now },
                    endDate: { $gte: now },
                })
                .session(session);

            // 3. Process Cart Items — verify availability, calculate sales
            let baseSubtotal = 0;
            let totalDiscountFromSales = 0;
            const orderProducts = [];

            for (const item of cart.products) {
                const product = await productModel
                    .findOne({ _id: item.productId, isActive: true, isDeleted: false })
                    .session(session);
                if (!product) throw new AppError(MESSAGES.PRODUCT_UNAVAILABLE, StatusCode.NOT_FOUND);

                const variant = await productVariantModel
                    .findOne({ _id: item.productVariantStockId, isActive: true, isDeleted: { $ne: true } })
                    .session(session);
                if (!variant) throw new AppError(MESSAGES.VARIANT_UNAVAILABLE, StatusCode.NOT_FOUND);

                if (variant.productId.toString() !== product._id.toString()) {
                    throw new AppError(MESSAGES.VARIANT_MISMATCH, StatusCode.BAD_REQUEST);
                }

                const { finalPrice, discountAmount } = calculateBestSaleDiscount(
                    variant.variantPrice,
                    product,
                    activeSales
                );

                baseSubtotal += finalPrice * item.quantityOrderedByUser;
                totalDiscountFromSales += discountAmount * item.quantityOrderedByUser;

                if (!item.productName || !item.productImage || !item.colorName || !item.sizeName) {
                    throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
                }

                orderProducts.push({
                    productId: item.productId as mongoose.Types.ObjectId,
                    productVariantStockId: item.productVariantStockId as mongoose.Types.ObjectId,
                    productName: item.productName,
                    productImage: item.productImage,
                    colorName: item.colorName,
                    sizeName: item.sizeName,
                    originalPrice: variant.variantPrice,
                    saleDiscount: discountAmount,
                    variantPrice: finalPrice,
                    quantityOrderedByUser: item.quantityOrderedByUser,
                    subtotal: Number((finalPrice * item.quantityOrderedByUser).toFixed(2)),
                });
            }

            baseSubtotal = Number(baseSubtotal.toFixed(2));
            totalDiscountFromSales = Number(totalDiscountFromSales.toFixed(2));

            // 4. Apply Coupon Logic
            let totalDiscount = 0;
            let appliedCoupon = null;

            if (orderData.couponCode) {
                const res = await couponServices.validateCoupon(
                    orderData.couponCode,
                    baseSubtotal,
                    session,
                    userId,
                    uuid
                );
                totalDiscount = res.totalDiscount;
                appliedCoupon = res.coupon;
            }

            // 4.5. Atomic Stock Decrements
            for (const item of cart.products) {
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

            // 5. Calculate Final Total
            const tax = 0;
            const shippingFee = 0;
            const total = Math.max(0, Number((baseSubtotal - totalDiscount + tax + shippingFee).toFixed(2)));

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
                isDeleted: false,
            };
            if (orderData.idempotencyKey) {
                newOrderData.idempotencyKey = orderData.idempotencyKey;
            }
            if (appliedCoupon) {
                newOrderData.coupon = {
                    couponId: appliedCoupon._id as mongoose.Types.ObjectId,
                    couponCode: appliedCoupon.couponCode,
                    couponDiscount: totalDiscount,
                };
            }
            if (userId) newOrderData.userId = new mongoose.Types.ObjectId(userId);
            else if (uuid) newOrderData.guestUuid = uuid;

            const createdOrders = await orderModel.create([newOrderData], { session });

            // 7. Atomic Coupon Usage Increment
            if (appliedCoupon) {
                const usedById = userId || uuid;
                const updateDoc: Record<string, unknown> = { $inc: { usedCount: 1 } };
                const couponQuery: Record<string, unknown> = { _id: appliedCoupon._id };

                if (usedById) {
                    updateDoc.$push = { usedBy: usedById };
                    couponQuery.usedBy = { $ne: usedById };
                }

                if (appliedCoupon.usageLimit) {
                    couponQuery.usedCount = { $lt: appliedCoupon.usageLimit };
                }

                const updatedCoupon = await couponModel.findOneAndUpdate(couponQuery, updateDoc, {
                    session,
                    returnDocument: "after",
                });

                if (!updatedCoupon) {
                    throw new AppError("Coupon already used or limit reached.", StatusCode.BAD_REQUEST);
                }
            }

            // 8. Clear Cart immediately for COD / Cash on Delivery (Stripe clears upon webhook completion)
            if (isCodPaymentMethod(orderData.paymentMethod)) {
                await cartModel.findByIdAndDelete(cart._id, { session });
            }

            return createdOrders[0];
        });

        // Post-transaction: Send Order Confirmation Email
        if (result) {
            if (result.userId) {
                userModel
                    .findById(result.userId)
                    .then((user) => {
                        if (user?.userEmail) {
                            sendOrderConfirmation(user.userEmail, result).catch((err) =>
                                logger.error("Order confirmation email failed:", err)
                            );
                        }
                    })
                    .catch((err) => logger.error("Order email user lookup failed:", err));
            } else if (result.shippingAddress?.email) {
                sendOrderConfirmation(result.shippingAddress.email, result).catch((err) =>
                    logger.error("Guest order confirmation email failed:", err)
                );
            }
        }

        return result;
    } catch (error: unknown) {
        // Gracefully handle concurrent idempotency duplicate key within same owner scope
        if (
            error &&
            typeof error === "object" &&
            "code" in error &&
            (error as { code: number }).code === 11000 &&
            orderData.idempotencyKey &&
            (userId || uuid)
        ) {
            const existingOrder = await orderModel.findOne({
                idempotencyKey: orderData.idempotencyKey,
                ...ownerScope,
                isDeleted: false,
            });
            if (existingOrder) return existingOrder;
        }
        throw error;
    } finally {
        await session.endSession();
    }
};

const ALLOWED_ORDER_SORT_FIELDS = new Set(["createdAt", "total", "orderStatus", "updatedAt"]);

const getAllOrder = async (
    query: { page?: string; limit?: string; sort?: string; status?: string; search?: string; from?: string; to?: string } = {}
) => {
    const { page, limit, skip } = parsePagination(query.page, query.limit, 10, 100);

    let sortObj: Record<string, 1 | -1> = { createdAt: -1 };
    if (query.sort) {
        const parsedSort: Record<string, 1 | -1> = {};
        for (const rawField of query.sort.split(",")) {
            const desc = rawField.startsWith("-");
            const field = desc ? rawField.slice(1) : rawField;
            if (ALLOWED_ORDER_SORT_FIELDS.has(field)) {
                parsedSort[field] = desc ? -1 : 1;
            }
        }
        if (Object.keys(parsedSort).length > 0) {
            sortObj = parsedSort;
        }
    }

    const filterQuery: Record<string, unknown> = { isDeleted: false };
    if (query.status) {
        filterQuery.orderStatus = query.status;
    }

    if (query.from || query.to) {
        const dateFilter: Record<string, Date> = {};
        if (query.from && !Number.isNaN(Date.parse(query.from))) {
            dateFilter.$gte = new Date(query.from);
        }
        if (query.to && !Number.isNaN(Date.parse(query.to))) {
            const end = new Date(query.to);
            end.setHours(23, 59, 59, 999);
            dateFilter.$lte = end;
        }
        if (Object.keys(dateFilter).length > 0) {
            filterQuery.createdAt = dateFilter;
        }
    }

    if (query.search && query.search.trim()) {
        const term = query.search.trim();
        if (mongoose.Types.ObjectId.isValid(term)) {
            filterQuery.$or = [{ _id: term }, { userId: term }];
        }
    }

    const [totalDocuments, allOrders] = await Promise.all([
        orderModel.countDocuments(filterQuery),
        orderModel
            .find(filterQuery)
            .populate("userId", "userName userEmail")
            .sort(sortObj)
            .skip(skip)
            .limit(limit),
    ]);

    const totalPages = Math.ceil(totalDocuments / limit);

    return {
        totalItems: totalDocuments,
        totalPages,
        currentPage: page,
        limit,
        hasNext: page < totalPages,
        hasPrev: page > 1,
        orders: allOrders,
        totalOrders: totalDocuments,
    };
};

const getOrderById = async (
    _id: string,
    isAdminUser = false,
    userId?: string,
    uuid?: string
) => {
    validateObjectId(_id, "order ID");
    const order = await orderModel.findOne({ _id, isDeleted: false }).populate("userId", "userName userEmail");
    if (!order) return null;

    if (!isAdminUser) {
        let ownerMatch = false;
        if (userId) {
            ownerMatch = extractIdString(order.userId) === userId;
        } else if (uuid) {
            ownerMatch = order.guestUuid === uuid;
        }
        if (!ownerMatch) throw new AppError(MESSAGES.ORDER_NOT_FOUND, StatusCode.NOT_FOUND);
    }

    return order;
};

const getMyOrders = async (userId: string) => {
    if (!userId) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    return orderModel.find({ userId, isDeleted: false, isDeletedByUser: false }).sort({ createdAt: -1 });
};

const updateOrder = async (_id: string, updateData: Partial<IOrder>) => {
    validateObjectId(_id, "order ID");

    const session = await mongoose.startSession();
    try {
        const result = await executeTransaction(session, async () => {
            const existingOrder = await orderModel.findOne({ _id, isDeleted: false }).session(session);
            if (!existingOrder) throw new AppError(MESSAGES.ORDER_NOT_FOUND, StatusCode.NOT_FOUND);

            const previousStatus = existingOrder.orderStatus;
            const newStatus = updateData.orderStatus;

            const safeUpdateData: Record<string, unknown> = {};
            if (typeof updateData.adminNote === "string") {
                safeUpdateData.adminNote = updateData.adminNote;
            }

            let shouldRefund = false;
            if (newStatus && previousStatus !== newStatus) {
                const allowedNext = ORDER_TRANSITIONS[previousStatus as SharedOrderStatus] || [];
                if (!allowedNext.includes(newStatus as SharedOrderStatus)) {
                    throw new AppError(
                        `Illegal order status transition from ${previousStatus} to ${newStatus}`,
                        StatusCode.BAD_REQUEST
                    );
                }

                await handleStockTransition(existingOrder, previousStatus, newStatus, session);
                if (!isInactiveOrderStatus(previousStatus) && isInactiveOrderStatus(newStatus)) {
                    shouldRefund = true;
                }

                safeUpdateData.orderStatus = newStatus;

                if (newStatus === OrderStatus.DELIVERED && isCodPaymentMethod(existingOrder.paymentMethod)) {
                    safeUpdateData.paymentStatus = OrderPaymentStatus.PAID;
                }
            }

            if (updateData.paymentStatus && updateData.paymentStatus !== existingOrder.paymentStatus) {
                const effectiveOrderStatus = (safeUpdateData.orderStatus as OrderStatus) || previousStatus;
                validateCodPaymentStatusChange(existingOrder, updateData.paymentStatus, effectiveOrderStatus);
                safeUpdateData.paymentStatus = updateData.paymentStatus;
            }

            const updatedOrder = await orderModel.findByIdAndUpdate(_id, safeUpdateData, {
                returnDocument: "after",
                runValidators: true,
                session,
            });

            if (updatedOrder && safeUpdateData.paymentStatus && isCodPaymentMethod(updatedOrder.paymentMethod)) {
                await syncCodPaymentRecord(updatedOrder, safeUpdateData.paymentStatus as OrderPaymentStatus, session);
            }
            return { updatedOrder, shouldRefund };
        });

        if (result.shouldRefund && result.updatedOrder) {
            await processOrderRefund(result.updatedOrder);
        }
        return result.updatedOrder;
    } finally {
        await session.endSession();
    }
};

const bulkUpdateStatus = async (orderIds: string[], toStatus: string) => {
    if (!orderIds || !toStatus) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);

    const matchingOrders = await orderModel.find({ _id: { $in: orderIds }, isDeleted: false });

    const results = await Promise.all(
        matchingOrders.map(async (order) => {
            try {
                await updateOrder(order._id.toString(), { orderStatus: toStatus as OrderStatus });
                return true;
            } catch (error) {
                logger.warn(`Failed to bulk update order ${String(order._id)}: ${error instanceof Error ? error.message : String(error)}`);
                return false;
            }
        })
    );

    const modifiedCount = results.filter(Boolean).length;
    return { modifiedCount, totalMatched: matchingOrders.length };
};

const deleteOrder = async (_id: string) => {
    validateObjectId(_id, "order ID");

    const session = await mongoose.startSession();
    try {
        const result = await executeTransaction(session, async () => {
            const existingOrder = await orderModel.findOne({ _id, isDeleted: false }).session(session);
            if (!existingOrder) throw new AppError(MESSAGES.ORDER_NOT_FOUND, StatusCode.NOT_FOUND);

            let shouldRefund = false;
            // Only restock & refund if not already cancelled or returned
            if (!isInactiveOrderStatus(existingOrder.orderStatus)) {
                await handleStockTransition(existingOrder, existingOrder.orderStatus, OrderStatus.CANCELLED, session);
                shouldRefund = true;
            }

            const deletedOrder = await orderModel.findByIdAndUpdate(
                _id,
                { isDeleted: true, orderStatus: OrderStatus.CANCELLED },
                { returnDocument: "after", session }
            );
            return { deletedOrder, shouldRefund };
        });

        if (result.shouldRefund && result.deletedOrder) {
            await processOrderRefund(result.deletedOrder);
        }
        return result.deletedOrder;
    } finally {
        await session.endSession();
    }
};

const softDeleteOrderByUser = async (_id: string, userId: string) => {
    validateObjectId(_id, "order ID");
    if (!userId) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);

    const session = await mongoose.startSession();
    try {
        return await executeTransaction(session, async () => {
            const existingOrder = await orderModel
                .findOne({ _id, isDeleted: false, isDeletedByUser: false })
                .session(session);
            if (!existingOrder) throw new AppError(MESSAGES.ORDER_NOT_FOUND, StatusCode.NOT_FOUND);

            if (existingOrder.userId?.toString() !== userId) {
                throw new AppError(MESSAGES.ORDER_NOT_FOUND, StatusCode.NOT_FOUND);
            }

            return orderModel.findByIdAndUpdate(
                _id,
                { isDeletedByUser: true },
                { returnDocument: "after", session }
            );
        });
    } finally {
        await session.endSession();
    }
};

const CUSTOMER_CANCELLABLE_STATUSES = new Set<OrderStatus>([
    OrderStatus.PENDING,
    OrderStatus.PROCESSING,
]);

const cancelOrder = async (
    _id: string,
    isAdminUser = false,
    userId?: string,
    uuid?: string,
    abandon = false
) => {
    validateObjectId(_id, "order ID");

    const session = await mongoose.startSession();
    try {
        const result = await executeTransaction(session, async () => {
            const existingOrder = await orderModel.findOne({ _id, isDeleted: false }).session(session);
            if (!existingOrder) throw new AppError(MESSAGES.ORDER_NOT_FOUND, StatusCode.NOT_FOUND);

            if (!isAdminUser) {
                let ownerMatch = false;
                if (userId) ownerMatch = existingOrder.userId?.toString() === userId;
                else if (uuid) ownerMatch = existingOrder.guestUuid === uuid;
                if (!ownerMatch) throw new AppError(MESSAGES.ORDER_NOT_FOUND, StatusCode.NOT_FOUND);

                if (!CUSTOMER_CANCELLABLE_STATUSES.has(existingOrder.orderStatus)) {
                    throw new AppError(
                        `Cannot cancel an order with status '${existingOrder.orderStatus}'.`,
                        StatusCode.BAD_REQUEST
                    );
                }
            } else {
                const allowedNext = ORDER_TRANSITIONS[existingOrder.orderStatus as SharedOrderStatus] || [];
                if (
                    existingOrder.orderStatus !== OrderStatus.CANCELLED &&
                    !allowedNext.includes(OrderStatus.CANCELLED)
                ) {
                    throw new AppError(
                        `Cannot cancel an order with status '${existingOrder.orderStatus}'.`,
                        StatusCode.BAD_REQUEST
                    );
                }
            }

            let shouldRefund = false;
            if (existingOrder.orderStatus !== OrderStatus.CANCELLED) {
                await handleStockTransition(existingOrder, existingOrder.orderStatus, OrderStatus.CANCELLED, session);
                shouldRefund = existingOrder.paymentStatus === OrderPaymentStatus.PAID;

                // Only permit abandon soft-delete on unpaid pending checkout sessions
                if (
                    abandon &&
                    existingOrder.orderStatus === OrderStatus.PENDING &&
                    existingOrder.paymentStatus !== OrderPaymentStatus.PAID
                ) {
                    existingOrder.isDeleted = true;
                }

                existingOrder.orderStatus = OrderStatus.CANCELLED;
                await existingOrder.save({ session });
            }

            return { existingOrder, shouldRefund };
        });

        if (result.shouldRefund) {
            await processOrderRefund(result.existingOrder);
        }
        return result.existingOrder;
    } finally {
        await session.endSession();
    }
};

const updateStatus = async (_id: string, newStatus: OrderStatus) => {
    validateObjectId(_id, "order ID");

    const session = await mongoose.startSession();
    try {
        const result = await executeTransaction(session, async () => {
            const existingOrder = await orderModel.findOne({ _id, isDeleted: false }).session(session);
            if (!existingOrder) throw new AppError(MESSAGES.ORDER_NOT_FOUND, StatusCode.NOT_FOUND);

            let shouldRefund = false;
            if (newStatus && existingOrder.orderStatus !== newStatus) {
                const allowedNext = ORDER_TRANSITIONS[existingOrder.orderStatus as SharedOrderStatus] || [];
                if (!allowedNext.includes(newStatus as SharedOrderStatus)) {
                    throw new AppError(
                        `Illegal order status transition from ${existingOrder.orderStatus} to ${newStatus}`,
                        StatusCode.BAD_REQUEST
                    );
                }

                await handleStockTransition(existingOrder, existingOrder.orderStatus, newStatus, session);
                if (!isInactiveOrderStatus(existingOrder.orderStatus) && isInactiveOrderStatus(newStatus)) {
                    shouldRefund = true;
                }

                let codMarkedPaid = false;
                if (newStatus === OrderStatus.DELIVERED && isCodPaymentMethod(existingOrder.paymentMethod)) {
                    existingOrder.paymentStatus = OrderPaymentStatus.PAID;
                    codMarkedPaid = true;
                }

                existingOrder.orderStatus = newStatus;
                await existingOrder.save({ session });

                if (codMarkedPaid) {
                    await syncCodPaymentRecord(existingOrder, OrderPaymentStatus.PAID, session);
                }
            }

            return { existingOrder, shouldRefund };
        });

        if (result.shouldRefund) {
            await processOrderRefund(result.existingOrder);
        }
        return result.existingOrder;
    } finally {
        await session.endSession();
    }
};

const updatePaymentStatus = async (_id: string, newPaymentStatus: OrderPaymentStatus) => {
    validateObjectId(_id, "order ID");

    const session = await mongoose.startSession();
    try {
        return await executeTransaction(session, async () => {
            const existingOrder = await orderModel.findOne({ _id, isDeleted: false }).session(session);
            if (!existingOrder) throw new AppError(MESSAGES.ORDER_NOT_FOUND, StatusCode.NOT_FOUND);

            validateCodPaymentStatusChange(existingOrder, newPaymentStatus, existingOrder.orderStatus);

            if (existingOrder.paymentStatus !== newPaymentStatus) {
                existingOrder.paymentStatus = newPaymentStatus;
                await existingOrder.save({ session });
                await syncCodPaymentRecord(existingOrder, newPaymentStatus, session);
            }

            return existingOrder;
        });
    } finally {
        await session.endSession();
    }
};

export default {
    addOrder,
    getAllOrder,
    getOrderById,
    getMyOrders,
    updateOrder,
    deleteOrder,
    cancelOrder,
    softDeleteOrderByUser,
    updateStatus,
    updatePaymentStatus,
    bulkUpdateStatus,
};
