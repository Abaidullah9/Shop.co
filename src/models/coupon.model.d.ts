import mongoose from "mongoose";
import { CouponType } from "../utils/helper/constants/enum";
export interface ICoupon extends mongoose.Document {
    couponCode: string;
    discount: number;
    couponType: CouponType;
    maxDiscount?: number;
    minAmount?: number;
    startDate: Date;
    expiryDate: Date;
    isActive: boolean;
    usageLimit?: number;
    usedCount: number;
    usedBy: string[];
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<ICoupon, {}, {}, {}, mongoose.Document<unknown, {}, ICoupon, {}, mongoose.DefaultSchemaOptions> & ICoupon & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, ICoupon>;
export default _default;
//# sourceMappingURL=coupon.model.d.ts.map