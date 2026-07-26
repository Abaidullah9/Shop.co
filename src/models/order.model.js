"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const enum_1 = require("../utils/helper/constants/enum");
const messages_1 = require("../utils/helper/constants/messages");
const orderSchema = new mongoose_1.default.Schema({
    userId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: 'User' },
    guestUuid: { type: String },
    products: [
        {
            productId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: 'Product', required: true },
            productVariantStockId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: 'ProductVariant', required: true },
            productName: { type: String, required: true },
            productImage: { type: String, required: true },
            colorName: { type: String, required: true },
            sizeName: { type: String, required: true },
            originalPrice: { type: Number, required: true },
            saleDiscount: { type: Number, default: 0 },
            variantPrice: { type: Number, required: true },
            quantityOrderedByUser: { type: Number, required: true },
            subtotal: { type: Number, required: true },
        },
    ],
    shippingAddress: {
        userName: { type: String, required: true },
        phone: { type: String, required: true },
        street: { type: String, required: true },
        city: { type: String, required: true },
        state: { type: String, default: "" },
        country: { type: String, required: true },
        zipcode: { type: String, default: "" },
        email: { type: String }
    },
    subtotal: { type: Number, required: true },
    coupon: {
        couponId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: 'Coupon', default: null },
        couponCode: { type: String },
        couponDiscount: { type: Number, default: 0 },
    },
    tax: { type: Number, required: true, default: 0 },
    shippingFee: { type: Number, required: true, default: 0 },
    discountFromSales: { type: Number, default: 0 },
    totalDiscount: { type: Number, default: 0 },
    total: { type: Number, required: true },
    paymentMethod: { type: String, required: [true, messages_1.MESSAGES.PAYMENT_METHOD_IS_REQUIRED] },
    paymentStatus: { type: String, enum: Object.values(enum_1.OrderPaymentStatus), default: enum_1.OrderPaymentStatus.PENDING },
    orderStatus: { type: String, enum: Object.values(enum_1.OrderStatus), default: enum_1.OrderStatus.PENDING },
    idempotencyKey: { type: String, unique: true, sparse: true },
    paymentIntentId: { type: String, sparse: true },
    isDeleted: { type: Boolean, default: false },
    isDeletedByUser: { type: Boolean, default: false },
}, { timestamps: true, optimisticConcurrency: true });
// Performance Indexes
orderSchema.index({ userId: 1 });
orderSchema.index({ guestUuid: 1 });
orderSchema.index({ orderStatus: 1 });
orderSchema.index({ createdAt: -1 });
exports.default = mongoose_1.default.model('Order', orderSchema);
//# sourceMappingURL=order.model.js.map