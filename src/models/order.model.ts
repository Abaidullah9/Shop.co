import mongoose from "mongoose";
import { OrderPaymentStatus, OrderStatus } from "../utils/helper/constants/enum";
import { MESSAGES } from "../utils/helper/constants/messages";

export interface IOrder extends mongoose.Document {
    userId?: mongoose.Types.ObjectId | null;
    guestUuid?: string;
    products: {
        productId: mongoose.Types.ObjectId;
        productVariantStockId: mongoose.Types.ObjectId;
        productName: string;
        productImage: string;
        colorName: string;
        sizeName: string;
        originalPrice: number;
        saleDiscount: number;
        variantPrice: number;
        quantityOrderedByUser: number;
        subtotal: number;
    }[];
    shippingAddress: {
        userName: string;
        phone: string;
        street: string;
        city: string;
        state?: string;
        country: string;
        zipcode?: string;
        email?: string;
    };
    subtotal: number;
    coupon?: {
        couponId?: mongoose.Types.ObjectId | null;
        couponCode?: string;
        couponDiscount?: number;
    };
    tax: number;
    shippingFee: number;
    discountFromSales: number;
    totalDiscount: number;
    total: number;
    paymentMethod: string;
    paymentStatus: OrderPaymentStatus;
    orderStatus: OrderStatus;
    adminNote?: string;
    idempotencyKey?: string;
    paymentIntentId?: string;
    isDeleted: boolean;
    isDeletedByUser: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const orderSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        guestUuid: { type: String },
        products: [
            {
                productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
                productVariantStockId: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "ProductVariant",
                    required: true,
                },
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
            email: { type: String },
        },
        subtotal: { type: Number, required: true },
        coupon: {
            couponId: { type: mongoose.Schema.Types.ObjectId, ref: "Coupon", default: null },
            couponCode: { type: String },
            couponDiscount: { type: Number, default: 0 },
        },
        tax: { type: Number, required: true, default: 0 },
        shippingFee: { type: Number, required: true, default: 0 },
        discountFromSales: { type: Number, default: 0 },
        totalDiscount: { type: Number, default: 0 },
        total: { type: Number, required: true },
        paymentMethod: { type: String, required: [true, MESSAGES.PAYMENT_METHOD_IS_REQUIRED] },
        paymentStatus: {
            type: String,
            enum: Object.values(OrderPaymentStatus),
            default: OrderPaymentStatus.PENDING,
        },
        orderStatus: {
            type: String,
            enum: Object.values(OrderStatus),
            default: OrderStatus.PENDING,
        },
        adminNote: { type: String, default: "" },
        idempotencyKey: { type: String, sparse: true },
        paymentIntentId: { type: String, index: true, sparse: true },
        isDeleted: { type: Boolean, default: false },
        isDeletedByUser: { type: Boolean, default: false },
    },
    { timestamps: true, optimisticConcurrency: true }
);

// Performance & Integrity Indexes
orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ guestUuid: 1, createdAt: -1 });
orderSchema.index({ orderStatus: 1, paymentMethod: 1, createdAt: 1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index(
    { idempotencyKey: 1, userId: 1 },
    { unique: true, partialFilterExpression: { idempotencyKey: { $exists: true, $type: "string" }, userId: { $exists: true } } }
);
orderSchema.index(
    { idempotencyKey: 1, guestUuid: 1 },
    { unique: true, partialFilterExpression: { idempotencyKey: { $exists: true, $type: "string" }, guestUuid: { $exists: true } } }
);

export default mongoose.model<IOrder>("Order", orderSchema);
