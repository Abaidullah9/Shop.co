"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const order_model_1 = __importDefault(require("../models/order.model"));
const productVariant_model_1 = __importDefault(require("../models/productVariant.model"));
const cart_model_1 = __importDefault(require("../models/cart.model"));
const coupon_model_1 = __importDefault(require("../models/coupon.model"));
const sale_model_1 = __importDefault(require("../models/sale.model"));
const product_model_1 = __importDefault(require("../models/product.model"));
const messages_1 = require("../utils/helper/constants/messages");
const enum_1 = require("../utils/helper/constants/enum");
const mongoose_1 = __importDefault(require("mongoose"));
const coupon_services_1 = __importDefault(require("./coupon.services"));
const user_model_1 = __importDefault(require("../models/user.model"));
const email_services_1 = require("../utils/helper/email.services");
const enum_2 = require("../utils/helper/constants/enum");
const AppError_1 = require("../utils/helper/AppError");
const service_helpers_1 = require("../utils/helper/service.helpers");
const ORDER_TRANSITIONS = {
    [enum_1.OrderStatus.PENDING]: [enum_1.OrderStatus.PROCESSING, enum_1.OrderStatus.CANCELLED],
    [enum_1.OrderStatus.PROCESSING]: [enum_1.OrderStatus.SHIPPED, enum_1.OrderStatus.CANCELLED],
    [enum_1.OrderStatus.SHIPPED]: [enum_1.OrderStatus.DELIVERED, enum_1.OrderStatus.RETURNED],
    [enum_1.OrderStatus.DELIVERED]: [enum_1.OrderStatus.RETURNED],
    [enum_1.OrderStatus.CANCELLED]: [],
    [enum_1.OrderStatus.RETURNED]: []
};
const addOrder = async (userId, uuid, orderData) => {
    const session = await mongoose_1.default.startSession();
    try {
        const result = await (0, service_helpers_1.executeTransaction)(session, async () => {
            // 0. Idempotency guard — if caller sent a key and an order already exists, return it
            if (orderData.idempotencyKey) {
                try {
                    const existingOrder = await order_model_1.default.findOne({ idempotencyKey: orderData.idempotencyKey, isDeleted: false }).session(session);
                    if (existingOrder)
                        return existingOrder;
                }
                catch (error) {
                    // Ignore query error, let uniqueness index handle it
                }
            }
            const allowedPaymentMethods = ["Stripe", "COD", "Cash on Delivery"];
            if (!allowedPaymentMethods.includes(orderData.paymentMethod)) {
                throw new AppError_1.AppError(messages_1.MESSAGES.INVALID_PAYMENT_METHOD, enum_2.StatusCode.BAD_REQUEST);
            }
            // 1. Fetch Cart (lazy fallback: userId first, then uuid)
            if (!userId && !uuid)
                throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_CART_IDENTIFIER, enum_2.StatusCode.BAD_REQUEST);
            let cart = userId ? await cart_model_1.default.findOne({ userId }).session(session) : null;
            if (!cart && uuid) {
                cart = await cart_model_1.default.findOne({ uuid }).session(session);
            }
            if (!cart || cart.products.length === 0)
                throw new AppError_1.AppError(messages_1.MESSAGES.CART_IS_EMPTY, enum_2.StatusCode.BAD_REQUEST);
            // 2. Fetch Active Sales
            const activeSales = await sale_model_1.default.find({
                isActive: true,
                startDate: { $lte: new Date() },
                endDate: { $gte: new Date() }
            }).session(session);
            // 3. Process Cart Items — apply sales, atomically decrement stock in one pass
            let baseSubtotal = 0;
            let totalDiscountFromSales = 0;
            const orderProducts = [];
            for (const item of cart.products) {
                const product = await product_model_1.default.findById(item.productId).session(session);
                if (!product || !product.isActive)
                    throw new AppError_1.AppError(messages_1.MESSAGES.PRODUCT_UNAVAILABLE, enum_2.StatusCode.NOT_FOUND);
                const variant = await productVariant_model_1.default.findById(item.productVariantStockId).session(session);
                if (!variant || !variant.isActive)
                    throw new AppError_1.AppError(messages_1.MESSAGES.VARIANT_UNAVAILABLE, enum_2.StatusCode.NOT_FOUND);
                if (variant.productId.toString() !== product._id.toString()) {
                    throw new AppError_1.AppError(messages_1.MESSAGES.VARIANT_MISMATCH, enum_2.StatusCode.BAD_REQUEST);
                }
                let itemPrice = variant.variantPrice; // use fresh price instead of item.variantPrice
                let bestDiscountAmt = 0;
                // Apply Sale Logic
                for (const sale of activeSales) {
                    let applies = false;
                    if (sale.applyOn === enum_1.ApplyOnType.PRODUCT && sale.productIds?.some(id => id.toString() === product._id.toString()))
                        applies = true;
                    if (sale.applyOn === enum_1.ApplyOnType.CATEGORY && sale.categoryIds?.some(id => id.toString() === product.categoryId.toString()))
                        applies = true;
                    if (sale.applyOn === enum_1.ApplyOnType.BRAND && sale.brandIds?.some(id => id.toString() === product.brandId.toString()))
                        applies = true;
                    if (sale.applyOn === enum_1.ApplyOnType.EVERYTHING)
                        applies = true;
                    if (applies) {
                        let discountAmt = 0;
                        if (sale.discountType === enum_1.DiscountType.FIXED) {
                            discountAmt = sale.discountValue;
                        }
                        else if (sale.discountType === enum_1.DiscountType.PERCENTAGE) {
                            discountAmt = itemPrice * (sale.discountValue / 100);
                        }
                        if (discountAmt > bestDiscountAmt)
                            bestDiscountAmt = discountAmt;
                    }
                }
                // Cap sale discount to not exceed item price
                if (bestDiscountAmt > itemPrice)
                    bestDiscountAmt = itemPrice;
                const finalItemPrice = itemPrice - bestDiscountAmt;
                baseSubtotal += (finalItemPrice * item.quantityOrderedByUser);
                totalDiscountFromSales += (bestDiscountAmt * item.quantityOrderedByUser);
                if (!item.productName || !item.productImage || !item.colorName || !item.sizeName) {
                    throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_2.StatusCode.BAD_REQUEST);
                }
                orderProducts.push({
                    productId: item.productId,
                    productVariantStockId: item.productVariantStockId,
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
                const res = await coupon_services_1.default.validateCoupon(orderData.couponCode, baseSubtotal, session, userId, uuid);
                totalDiscount = res.totalDiscount;
                appliedCoupon = res.coupon;
            }
            // 4.5. Pass 2: Atomic Stock Decrements (Writes)
            for (const item of cart.products) {
                const updatedVariant = await productVariant_model_1.default.findOneAndUpdate({
                    _id: item.productVariantStockId,
                    stockQuantity: { $gte: item.quantityOrderedByUser }
                }, { $inc: { stockQuantity: -item.quantityOrderedByUser } }, { session, returnDocument: 'after' });
                if (!updatedVariant) {
                    throw new AppError_1.AppError(messages_1.MESSAGES.INSUFFICIENT_STOCK, enum_2.StatusCode.BAD_REQUEST);
                }
                await (0, service_helpers_1.deactivateIfOutOfStock)(updatedVariant, session);
                await product_model_1.default.findByIdAndUpdate(item.productId, { $inc: { totalSold: item.quantityOrderedByUser } }, { session });
            }
            // 5. Calculate Final Total (0% tax, $0 shipping)
            const tax = 0;
            const shippingFee = 0;
            const total = baseSubtotal - totalDiscount + tax + shippingFee;
            // 6. Create Order
            const newOrderData = {
                products: orderProducts,
                subtotal: baseSubtotal,
                discountFromSales: totalDiscountFromSales,
                totalDiscount,
                tax,
                shippingFee,
                total,
                shippingAddress: orderData.shippingAddress,
                paymentMethod: orderData.paymentMethod,
                orderStatus: enum_1.OrderStatus.PENDING,
                isDeleted: false
            };
            if (orderData.idempotencyKey) {
                newOrderData.idempotencyKey = orderData.idempotencyKey;
            }
            if (appliedCoupon) {
                newOrderData.coupon = {
                    couponId: appliedCoupon._id,
                    couponCode: appliedCoupon.couponCode,
                    couponDiscount: totalDiscount
                };
            }
            if (userId)
                newOrderData.userId = new mongoose_1.default.Types.ObjectId(userId);
            else if (uuid)
                newOrderData.guestUuid = uuid;
            let newOrder;
            newOrder = await order_model_1.default.create([newOrderData], { session });
            // 7. Coupon Increment
            if (appliedCoupon) {
                const usedById = userId || uuid;
                const updateDoc = { $inc: { usedCount: 1 } };
                const query = { _id: appliedCoupon._id };
                if (usedById) {
                    updateDoc.$push = { usedBy: usedById };
                    query.usedBy = { $ne: usedById }; // Atomic check: user hasn't used it yet
                }
                if (appliedCoupon.usageLimit) {
                    query.usedCount = { $lt: appliedCoupon.usageLimit }; // Atomic check: under limit
                }
                const updatedCoupon = await coupon_model_1.default.findOneAndUpdate(query, updateDoc, { session, returnDocument: 'after' });
                if (!updatedCoupon) {
                    throw new AppError_1.AppError("Coupon already used or limit reached.", enum_2.StatusCode.BAD_REQUEST);
                }
            }
            // 8. Wipe Cart immediately ONLY for COD. Stripe will wipe upon successful webhook validation.
            if (orderData.paymentMethod?.toUpperCase() === 'COD') {
                await cart_model_1.default.findByIdAndDelete(cart._id, { session });
            }
            return newOrder[0];
        });
        session.endSession();
        // Post-transaction: Send Order Confirmation Email
        if (result) {
            if (result.userId) {
                user_model_1.default.findById(result.userId).then(user => {
                    if (user && user.userEmail) {
                        (0, email_services_1.sendOrderConfirmation)(user.userEmail, result).catch(console.error);
                    }
                }).catch(console.error);
            }
            else if (result.shippingAddress && result.shippingAddress.email) {
                (0, email_services_1.sendOrderConfirmation)(result.shippingAddress.email, result).catch(console.error);
            }
        }
        return result;
    }
    catch (error) {
        session.endSession();
        // If the transaction aborted due to an idempotency duplicate key, fetch and return the order gracefully
        if (error && typeof error === 'object' && 'code' in error && error.code === 11000 && orderData.idempotencyKey) {
            const existingOrder = await order_model_1.default.findOne({ idempotencyKey: orderData.idempotencyKey, isDeleted: false });
            if (existingOrder)
                return existingOrder;
        }
        throw error;
    }
};
const getAllOrder = async (query = {}) => {
    const page = parseInt(query.page || '1', 10) || 1;
    const limit = parseInt(query.limit || '10', 10) || 10;
    const skip = (page - 1) * limit;
    let sortObj = { createdAt: -1 };
    if (query.sort) {
        sortObj = {};
        query.sort.split(',').forEach(field => {
            if (field.startsWith('-')) {
                sortObj[field.substring(1)] = -1;
            }
            else {
                sortObj[field] = 1;
            }
        });
    }
    const filterQuery = { isDeleted: false };
    if (query.status) {
        filterQuery.orderStatus = query.status;
    }
    // We handle search after population because it searches user name
    // Alternatively, we can search by order _id directly:
    if (query.search) {
        if (mongoose_1.default.Types.ObjectId.isValid(query.search)) {
            filterQuery._id = query.search;
        }
    }
    const totalDocuments = await order_model_1.default.countDocuments(filterQuery);
    const allOrders = await order_model_1.default.find(filterQuery)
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
};
const getOrderById = async (_id, isAdminUser = false, userId, uuid) => {
    const order = await order_model_1.default.findOne({ _id, isDeleted: false }).populate('userId', 'userName userEmail');
    if (!order)
        return null;
    // Ownership check: if requester is not admin, verify they own this order
    // Note: userId is populated by Mongoose, so it's an object { _id, userName, userEmail }
    if (!isAdminUser) {
        let ownerMatch = false;
        if (userId) {
            // userId is populated by Mongoose: { _id, userName, userEmail }
            const orderUserId = order.userId?._id?.toString() || '';
            ownerMatch = orderUserId === userId;
        }
        else if (uuid) {
            ownerMatch = order.guestUuid === uuid;
        }
        if (!ownerMatch)
            throw new AppError_1.AppError(messages_1.MESSAGES.ORDER_NOT_FOUND, enum_2.StatusCode.NOT_FOUND);
    }
    return order;
};
const getMyOrders = async (userId) => {
    if (!userId)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_2.StatusCode.BAD_REQUEST);
    const orders = await order_model_1.default.find({ userId, isDeleted: false, isDeletedByUser: false }).sort({ createdAt: -1 });
    return orders;
};
const updateOrder = async (_id, updateData) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_2.StatusCode.BAD_REQUEST);
    const session = await mongoose_1.default.startSession();
    const result = await (0, service_helpers_1.executeTransaction)(session, async () => {
        const existingOrder = await order_model_1.default.findOne({ _id, isDeleted: false }).session(session);
        if (!existingOrder)
            throw new AppError_1.AppError(messages_1.MESSAGES.ORDER_NOT_FOUND, enum_2.StatusCode.NOT_FOUND);
        const previousStatus = existingOrder.orderStatus;
        const newStatus = updateData.orderStatus;
        let shouldRefund = false;
        if (newStatus && previousStatus !== newStatus) {
            // State Machine Validation
            if (!ORDER_TRANSITIONS[previousStatus]?.includes(newStatus)) {
                throw new AppError_1.AppError(`Illegal order status transition from ${previousStatus} to ${newStatus}`, enum_2.StatusCode.BAD_REQUEST);
            }
            await (0, service_helpers_1.handleStockTransition)(existingOrder, previousStatus, newStatus, session);
            if (previousStatus !== enum_1.OrderStatus.CANCELLED && newStatus === enum_1.OrderStatus.CANCELLED) {
                shouldRefund = true;
            }
        }
        // Strip sensitive financial fields to prevent arbitrary admin edits
        const safeUpdateData = { ...updateData };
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
        const updatedOrder = await order_model_1.default.findByIdAndUpdate(_id, safeUpdateData, { returnDocument: 'after', session });
        return { updatedOrder, shouldRefund };
    });
    session.endSession();
    if (result.shouldRefund && result.updatedOrder)
        await (0, service_helpers_1.processOrderRefund)(result.updatedOrder);
    return result.updatedOrder;
};
const bulkUpdateStatus = async (orderIds, toStatus) => {
    if (!orderIds || !toStatus)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_2.StatusCode.BAD_REQUEST);
    // Find all matching orders
    const matchingOrders = await order_model_1.default.find({ _id: { $in: orderIds }, isDeleted: false });
    let modifiedCount = 0;
    // Process all concurrently
    const results = await Promise.all(matchingOrders.map(async (order) => {
        try {
            await updateOrder(order._id.toString(), { orderStatus: toStatus });
            return true;
        }
        catch (error) {
            console.error(`Failed to bulk update order ${order._id}:`, error);
            return false;
        }
    }));
    modifiedCount = results.filter(Boolean).length;
    return { modifiedCount, totalMatched: matchingOrders.length };
};
const deleteOrder = async (_id) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_2.StatusCode.BAD_REQUEST);
    const session = await mongoose_1.default.startSession();
    const result = await (0, service_helpers_1.executeTransaction)(session, async () => {
        const existingOrder = await order_model_1.default.findOne({ _id, isDeleted: false }).session(session);
        if (!existingOrder)
            throw new AppError_1.AppError(messages_1.MESSAGES.ORDER_NOT_FOUND, enum_2.StatusCode.NOT_FOUND);
        let shouldRefund = false;
        // Soft delete the order
        // We also need to restore stock if the order wasn't already cancelled
        if (existingOrder.orderStatus !== enum_1.OrderStatus.CANCELLED) {
            await (0, service_helpers_1.handleStockTransition)(existingOrder, existingOrder.orderStatus, enum_1.OrderStatus.CANCELLED, session);
            shouldRefund = true;
        }
        const deletedOrder = await order_model_1.default.findByIdAndUpdate(_id, { isDeleted: true, orderStatus: enum_1.OrderStatus.CANCELLED }, { returnDocument: 'after', session });
        return { deletedOrder, shouldRefund };
    });
    session.endSession();
    if (result.shouldRefund && result.deletedOrder)
        await (0, service_helpers_1.processOrderRefund)(result.deletedOrder);
    return result.deletedOrder;
};
const softDeleteOrderByUser = async (_id, userId) => {
    if (!_id || !userId)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_2.StatusCode.BAD_REQUEST);
    const session = await mongoose_1.default.startSession();
    const result = await (0, service_helpers_1.executeTransaction)(session, async () => {
        const existingOrder = await order_model_1.default.findOne({ _id, isDeleted: false, isDeletedByUser: false }).session(session);
        if (!existingOrder)
            throw new AppError_1.AppError(messages_1.MESSAGES.ORDER_NOT_FOUND, enum_2.StatusCode.NOT_FOUND);
        if (existingOrder.userId?.toString() !== userId) {
            throw new AppError_1.AppError(messages_1.MESSAGES.ORDER_NOT_FOUND, enum_2.StatusCode.NOT_FOUND); // Ownership check
        }
        const deletedOrder = await order_model_1.default.findByIdAndUpdate(_id, { isDeletedByUser: true }, { returnDocument: 'after', session });
        return deletedOrder;
    });
    session.endSession();
    return result;
};
const cancelOrder = async (_id, isAdminUser = false, userId, uuid, abandon = false) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_2.StatusCode.BAD_REQUEST);
    const session = await mongoose_1.default.startSession();
    const result = await (0, service_helpers_1.executeTransaction)(session, async () => {
        const existingOrder = await order_model_1.default.findOne({ _id, isDeleted: false }).session(session);
        if (!existingOrder)
            throw new AppError_1.AppError(messages_1.MESSAGES.ORDER_NOT_FOUND, enum_2.StatusCode.NOT_FOUND);
        // Ownership check
        if (!isAdminUser) {
            let ownerMatch = false;
            if (userId)
                ownerMatch = existingOrder.userId?.toString() === userId;
            else if (uuid)
                ownerMatch = existingOrder.guestUuid === uuid;
            if (!ownerMatch)
                throw new AppError_1.AppError(messages_1.MESSAGES.ORDER_NOT_FOUND, enum_2.StatusCode.NOT_FOUND);
        }
        let shouldRefund = false;
        if (existingOrder.orderStatus !== enum_1.OrderStatus.CANCELLED) {
            await (0, service_helpers_1.handleStockTransition)(existingOrder, existingOrder.orderStatus, enum_1.OrderStatus.CANCELLED, session);
            shouldRefund = true;
            existingOrder.orderStatus = enum_1.OrderStatus.CANCELLED;
            if (abandon) {
                existingOrder.isDeleted = true;
            }
            await existingOrder.save({ session });
        }
        return { existingOrder, shouldRefund };
    });
    session.endSession();
    if (result.shouldRefund)
        await (0, service_helpers_1.processOrderRefund)(result.existingOrder);
    return result.existingOrder;
};
const updateStatus = async (_id, newStatus) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_2.StatusCode.BAD_REQUEST);
    const session = await mongoose_1.default.startSession();
    const result = await (0, service_helpers_1.executeTransaction)(session, async () => {
        const existingOrder = await order_model_1.default.findOne({ _id, isDeleted: false }).session(session);
        if (!existingOrder)
            throw new AppError_1.AppError(messages_1.MESSAGES.ORDER_NOT_FOUND, enum_2.StatusCode.NOT_FOUND);
        // State Machine Validation
        if (newStatus && existingOrder.orderStatus !== newStatus) {
            if (!ORDER_TRANSITIONS[existingOrder.orderStatus]?.includes(newStatus)) {
                throw new AppError_1.AppError(`Illegal order status transition from ${existingOrder.orderStatus} to ${newStatus}`, enum_2.StatusCode.BAD_REQUEST);
            }
        }
        let shouldRefund = false;
        if (existingOrder.orderStatus !== newStatus) {
            await (0, service_helpers_1.handleStockTransition)(existingOrder, existingOrder.orderStatus, newStatus, session);
            if (existingOrder.orderStatus !== enum_1.OrderStatus.CANCELLED && newStatus === enum_1.OrderStatus.CANCELLED) {
                shouldRefund = true;
            }
            if (newStatus === enum_1.OrderStatus.DELIVERED && (existingOrder.paymentMethod === 'COD' || existingOrder.paymentMethod === 'Cash on Delivery')) {
                existingOrder.paymentStatus = enum_1.OrderPaymentStatus.PAID;
            }
            existingOrder.orderStatus = newStatus;
            await existingOrder.save({ session });
        }
        return { existingOrder, shouldRefund };
    });
    session.endSession();
    if (result.shouldRefund)
        await (0, service_helpers_1.processOrderRefund)(result.existingOrder);
    return result.existingOrder;
};
exports.default = {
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
};
//# sourceMappingURL=order.services.js.map