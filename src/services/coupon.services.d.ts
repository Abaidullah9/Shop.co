import { CreateCouponDto } from "../utils/dtos/dtos/coupon.dto";
declare const addCoupon: (couponData: CreateCouponDto) => Promise<mongoose.Document<unknown, {}, import("../models/coupon.model").ICoupon, {}, mongoose.DefaultSchemaOptions> & import("../models/coupon.model").ICoupon & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const getAllCoupon: (isAdminUser?: boolean) => Promise<(mongoose.Document<unknown, {}, import("../models/coupon.model").ICoupon, {}, mongoose.DefaultSchemaOptions> & import("../models/coupon.model").ICoupon & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
})[]>;
declare const getCouponById: (_id: string, isAdminUser?: boolean) => Promise<(mongoose.Document<unknown, {}, import("../models/coupon.model").ICoupon, {}, mongoose.DefaultSchemaOptions> & import("../models/coupon.model").ICoupon & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}) | null>;
declare const updateCoupon: (_id: string, updateData: Partial<CreateCouponDto>) => Promise<mongoose.Document<unknown, {}, import("../models/coupon.model").ICoupon, {}, mongoose.DefaultSchemaOptions> & import("../models/coupon.model").ICoupon & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const deleteCoupon: (_id: string) => Promise<mongoose.Document<unknown, {}, import("../models/coupon.model").ICoupon, {}, mongoose.DefaultSchemaOptions> & import("../models/coupon.model").ICoupon & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const updateStatus: (_id: string, isActive: boolean) => Promise<mongoose.Document<unknown, {}, import("../models/coupon.model").ICoupon, {}, mongoose.DefaultSchemaOptions> & import("../models/coupon.model").ICoupon & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
import mongoose, { ClientSession } from "mongoose";
declare const validateCoupon: (couponCode: string, cartSubtotal: number, session?: ClientSession | null, userId?: string, guestUuid?: string) => Promise<{
    coupon: mongoose.Document<unknown, {}, import("../models/coupon.model").ICoupon, {}, mongoose.DefaultSchemaOptions> & import("../models/coupon.model").ICoupon & Required<{
        _id: mongoose.Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    };
    totalDiscount: number;
}>;
declare const _default: {
    addCoupon: typeof addCoupon;
    getAllCoupon: typeof getAllCoupon;
    getCouponById: typeof getCouponById;
    updateCoupon: typeof updateCoupon;
    deleteCoupon: typeof deleteCoupon;
    updateStatus: typeof updateStatus;
    validateCoupon: typeof validateCoupon;
};
export default _default;
//# sourceMappingURL=coupon.services.d.ts.map