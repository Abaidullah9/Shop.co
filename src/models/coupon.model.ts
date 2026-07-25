import mongoose from "mongoose";
import { CouponType } from "../utils/helper/constants/enum";
import { MESSAGES } from "../utils/helper/constants/messages";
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
  usedBy: string[]; // Store userId or guestUuid
  createdAt: Date;
  updatedAt: Date;
}

const couponSchema = new mongoose.Schema(
  {
    couponCode: { type: String, required: [true, MESSAGES.COUPON_CODE_IS_REQUIRED], unique: true },
    discount: { type: Number, required: true },
    couponType: { type: String, enum: Object.values(CouponType), required: true },
    maxDiscount: { type: Number },
    minAmount: { type: Number, default: 0 },
    startDate: { type: Date, required: true },
    expiryDate: { type: Date, required: [true, MESSAGES.EXPIRY_DATE_IS_REQUIRED] },
    isActive: { type: Boolean, default: true },
    usageLimit: { type: Number },
    usedCount: { type: Number, default: 0 },
    usedBy: [{ type: String }]
  },
  { timestamps: true, optimisticConcurrency: true }
);
export default mongoose.model<ICoupon>('Coupon', couponSchema);