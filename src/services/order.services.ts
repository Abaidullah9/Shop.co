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
import userModel from "../models/user.model";
import { sendOrderConfirmation } from "../utils/helper/email.services";

import paymentServices from "./payment.services";
import { PaymentStatus, StatusCode } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import { executeTransaction, processOrderRefund, handleStockTransition, deactivateIfOutOfStock } from "../utils/helper/service.helpers";

const ORDER_TRANSITIONS: Record<string, string[]> = {
    [OrderStatus.PENDING]: [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
    [OrderStatus.PROCESSING]: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
    [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED, OrderStatus.RETURNED],
    [OrderStatus.DELIVERED]: [OrderStatus.RETURNED],
    [OrderStatus.CANCELLED]: [],
    [OrderStatus.RETURNED]: []
};

const addOrder = async (userId: string | undefined, uuid: string | undefined, orderData: CreateOrderDto) => {
    const session = await mongoose.startSession();

    try {
        const result = await executeTransaction(session, async () => {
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
                throw new AppError(MESSAGES.INVALID_PAYMENT_METHOD, StatusCode.BAD_REQUEST);
            }

            // 1. Fetch Cart (lazy fallback: userId first, then uuid)
            if (!userId && !uuid) throw new AppError(MESSAGES.MISSING_CART_IDENTIFIER, StatusCode.BAD_REQUEST);

            let cart = userId ? await cartModel.findOne({ userId }).session(session) : null;
            if (!cart && uuid) {
                cart = await cartModel.findOne({ uuid }).session(session);
            }
            if (!cart || cart.products.length === 0) throw new AppError(MESSAGES.CART_IS_EMPTY, StatusCode.BAD_REQUEST);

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
                if (!product || !product.isActive) throw new AppError(MESSAGES.PRODUCT_UNAVAILABLE, StatusCode.NOT_FOUND);

                const variant = await productVariantModel.findById(item.productVariantStockId).session(session);
                if (!variant || !variant.isActive) throw new AppError(MESSAGES.VARIANT_UNAVAILABLE, StatusCode.NOT_FOUND);

                if (variant.productId.toString() !== product._id.toString()) {
                    throw new AppError(MESSAGES.VARIANT_MISMATCH, StatusCode.BAD_REQUEST);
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
                    throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
                }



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

            // 4.5. Pass 2: Atomic Stock Decrements (Writes)
            for (const item of cart.products) {
                const updatedVariant = await productVariantModel.findOneAndUpdate(
                    {
                        _id: item.productVariantStockId,
                        stockQuantity: { $gte: item.quantityOrderedByUser }
                    },
                    { $inc: { stockQuantity: -item.quantityOrderedByUser } },
                    { session, returnDocument: 'after' }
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
                    { session, returnDocument: 'after' }
                );

                if (!updatedCoupon) {
                    throw new AppError("Coupon already used or limit reached.", StatusCode.BAD_REQUEST);
                }
            }

            // 8. Wipe Cart immediately ONLY for COD. Stripe will wipe upon successful webhook validation.
            if (orderData.paymentMethod?.toUpperCase() === 'COD') {
                await cartModel.findByIdAndDelete(cart._id, { session });
            }

            return newOrder[0];
        });

        session.endSession();

        // Post-transaction: Send Order Confirmation Email
        if (result) {
            if (result.userId) {
                userModel.findById(result.userId).then(user => {
                    if (user && user.userEmail) {
                        sendOrderConfirmation(user.userEmail, result).catch(console.error);
                    }
                }).catch(console.error);
            } else if (result.shippingAddress && result.shippingAddress.email) {
                sendOrderConfirmation(result.shippingAddress.email, result).catch(console.error);
            }
        }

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

const getAllOrder = async (query: { page?: string; limit?: string; sort?: string; status?: string; search?: string } = {}) => {
    const page = parseInt(query.page || '1', 10) || 1;
    const limit = parseInt(query.limit || '10', 10) || 10;
    const skip = (page - 1) * limit;

    let sortObj: any = { createdAt: -1 };
    if (query.sort) {
        sortObj = {};
        query.sort.split(',').forEach(field => {
            if (field.startsWith('-')) {
                sortObj[field.substring(1)] = -1;
            } else {
                sortObj[field] = 1;
            }
        });
    }

    const filterQuery: any = { isDeleted: false };
    if (query.status) {
        filterQuery.orderStatus = query.status;
    }
    
    // We handle search after population because it searches user name
    // Alternatively, we can search by order _id directly:
    if (query.search) {
        if (mongoose.Types.ObjectId.isValid(query.search)) {
            filterQuery._id = query.search;
        }
    }

    const totalDocuments = await orderModel.countDocuments(filterQuery);
    const allOrders = await orderModel.find(filterQuery)
        .populate('userId', 'userName userEmail')
        .sort(sortObj)
        .skip(skip)
        .limit(limit);

    const totalPages = Math.ceil(totalDocuments / limit);

    return {
        totalItems: totalDocuments,
        totalPages,
        currentPage: page,
        limit,
        hasNext: page < totalPages,
        hasPrev: page > 1,
        orders: allOrders,
        totalOrders: totalDocuments // Keep for backwards compatibility
    };
}

const getOrderById = async (_id: string, isAdminUser: boolean = false, userId?: string, uuid?: string) => {
    const order = await orderModel.findOne({ _id, isDeleted: false }).populate('userId', 'userName userEmail');
    if (!order) return null;

    // Ownership check: if requester is not admin, verify they own this order
    // Note: userId is populated by Mongoose, so it's an object { _id, userName, userEmail }
    if (!isAdminUser) {
        let ownerMatch = false;
        if (userId) {
            // userId is populated by Mongoose: { _id, userName, userEmail }
            const orderUserId = (order.userId as any)?._id?.toString() || '';
            ownerMatch = orderUserId === userId;
        } else if (uuid) {
            ownerMatch = order.guestUuid === uuid;
        }
        if (!ownerMatch) throw new AppError(MESSAGES.ORDER_NOT_FOUND, StatusCode.NOT_FOUND);
    }

    return order;
}

const getMyOrders = async (userId: string) => {
    if (!userId) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    const orders = await orderModel.find({ userId, isDeleted: false, isDeletedByUser: false }).sort({ createdAt: -1 });
    return orders;
}

const updateOrder = async (_id: string, updateData: Partial<IOrder>) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);

    const session = await mongoose.startSession();

    const result = await executeTransaction(session, async () => {
        const existingOrder = await orderModel.findOne({ _id, isDeleted: false }).session(session);
        if (!existingOrder) throw new AppError(MESSAGES.ORDER_NOT_FOUND, StatusCode.NOT_FOUND);

        const previousStatus = existingOrder.orderStatus;
        const newStatus = updateData.orderStatus;

        let shouldRefund = false;
        if (newStatus && previousStatus !== newStatus) {
            // State Machine Validation
            if (!ORDER_TRANSITIONS[previousStatus as string]?.includes(newStatus)) {
                throw new AppError(`Illegal order status transition from ${previousStatus} to ${newStatus}`, StatusCode.BAD_REQUEST);
            }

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

        const updatedOrder = await orderModel.findByIdAndUpdate(_id, safeUpdateData, { returnDocument: 'after', session });
        return { updatedOrder, shouldRefund };
    });

    session.endSession();
    if (result.shouldRefund && result.updatedOrder) await processOrderRefund(result.updatedOrder);
    return result.updatedOrder;
}

const bulkUpdateStatus = async (orderIds: string[], toStatus: string) => {
    if (!orderIds || !toStatus) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);

    // Find all matching orders
    const matchingOrders = await orderModel.find({ _id: { $in: orderIds }, isDeleted: false });
    
    let modifiedCount = 0;
    
    // Process all concurrently
    const results = await Promise.all(
        matchingOrders.map(async (order) => {
            try {
                await updateOrder(order._id.toString(), { orderStatus: toStatus as OrderStatus });
                return true;
            } catch (error) {
                console.error(`Failed to bulk update order ${order._id}:`, error);
                return false;
            }
        })
    );
    modifiedCount = results.filter(Boolean).length;
    
    return { modifiedCount, totalMatched: matchingOrders.length };
}

const deleteOrder = async (_id: string) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);

    const session = await mongoose.startSession();

    const result = await executeTransaction(session, async () => {
        const existingOrder = await orderModel.findOne({ _id, isDeleted: false }).session(session);
        if (!existingOrder) throw new AppError(MESSAGES.ORDER_NOT_FOUND, StatusCode.NOT_FOUND);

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
            { returnDocument: 'after', session }
        );
        return { deletedOrder, shouldRefund };
    });

    session.endSession();
    if (result.shouldRefund && result.deletedOrder) await processOrderRefund(result.deletedOrder);
    return result.deletedOrder;
}

const softDeleteOrderByUser = async (_id: string, userId: string) => {
    if (!_id || !userId) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);

    const session = await mongoose.startSession();

    const result = await executeTransaction(session, async () => {
        const existingOrder = await orderModel.findOne({ _id, isDeleted: false, isDeletedByUser: false }).session(session);
        if (!existingOrder) throw new AppError(MESSAGES.ORDER_NOT_FOUND, StatusCode.NOT_FOUND);

        if (existingOrder.userId?.toString() !== userId) {
            throw new AppError(MESSAGES.ORDER_NOT_FOUND, StatusCode.NOT_FOUND); // Ownership check
        }

        const deletedOrder = await orderModel.findByIdAndUpdate(
            _id,
            { isDeletedByUser: true },
            { returnDocument: 'after', session }
        );
        return deletedOrder;
    });

    session.endSession();
    return result;
}

const cancelOrder = async (_id: string, isAdminUser: boolean = false, userId?: string, uuid?: string, abandon: boolean = false) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);

    const session = await mongoose.startSession();

    const result = await executeTransaction(session, async () => {
        const existingOrder = await orderModel.findOne({ _id, isDeleted: false }).session(session);
        if (!existingOrder) throw new AppError(MESSAGES.ORDER_NOT_FOUND, StatusCode.NOT_FOUND);

        // Ownership check
        if (!isAdminUser) {
            let ownerMatch = false;
            if (userId) ownerMatch = existingOrder.userId?.toString() === userId;
            else if (uuid) ownerMatch = existingOrder.guestUuid === uuid;
            if (!ownerMatch) throw new AppError(MESSAGES.ORDER_NOT_FOUND, StatusCode.NOT_FOUND);
        }

        let shouldRefund = false;
        if (existingOrder.orderStatus !== OrderStatus.CANCELLED) {
            await handleStockTransition(existingOrder, existingOrder.orderStatus, OrderStatus.CANCELLED, session);
            shouldRefund = true;

            existingOrder.orderStatus = OrderStatus.CANCELLED;
            if (abandon) {
                existingOrder.isDeleted = true;
            }
            await existingOrder.save({ session });
        }

        return { existingOrder, shouldRefund };
    });

    session.endSession();
    if (result.shouldRefund) await processOrderRefund(result.existingOrder);
    return result.existingOrder;
}

const updateStatus = async (_id: string, newStatus: OrderStatus) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);

    const session = await mongoose.startSession();

    const result = await executeTransaction(session, async () => {
        const existingOrder = await orderModel.findOne({ _id, isDeleted: false }).session(session);
        if (!existingOrder) throw new AppError(MESSAGES.ORDER_NOT_FOUND, StatusCode.NOT_FOUND);

        // State Machine Validation
        if (newStatus && existingOrder.orderStatus !== newStatus) {
            if (!ORDER_TRANSITIONS[existingOrder.orderStatus as string]?.includes(newStatus)) {
                throw new AppError(`Illegal order status transition from ${existingOrder.orderStatus} to ${newStatus}`, StatusCode.BAD_REQUEST);
            }
        }

        let shouldRefund = false;
        if (existingOrder.orderStatus !== newStatus) {
            await handleStockTransition(existingOrder, existingOrder.orderStatus, newStatus, session);
            if (existingOrder.orderStatus !== OrderStatus.CANCELLED && newStatus === OrderStatus.CANCELLED) {
                shouldRefund = true;
            }

            if (newStatus === OrderStatus.DELIVERED && (existingOrder.paymentMethod === 'COD' || existingOrder.paymentMethod === 'Cash on Delivery')) {
                existingOrder.paymentStatus = OrderPaymentStatus.PAID;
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
    softDeleteOrderByUser,
    updateStatus,
    bulkUpdateStatus
}
