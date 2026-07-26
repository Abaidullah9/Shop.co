import { CouponType } from '../../helper/constants/enum';
export interface CreateCouponDto {
    couponCode: string;
    discount: number;
    couponType: CouponType;
    maxDiscount?: number;
    minAmount?: number;
    startDate: Date | string;
    expiryDate: Date | string;
    usageLimit?: number;
}
//# sourceMappingURL=coupon.dto.d.ts.map