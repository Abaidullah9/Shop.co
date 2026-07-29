import mongoose from 'mongoose';
import { OrderPaymentStatus, OrderStatus } from '../utils/helper/constants/enum';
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
    idempotencyKey?: string;
    paymentIntentId?: string;
    isDeleted: boolean;
    isDeletedByUser: boolean;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<IOrder, {}, {}, {}, mongoose.Document<unknown, {}, IOrder, {}, mongoose.DefaultSchemaOptions> & IOrder & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IOrder>;
export default _default;
//# sourceMappingURL=order.model.d.ts.map