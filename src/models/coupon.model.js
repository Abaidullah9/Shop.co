"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const enum_1 = require("../utils/helper/constants/enum");
const messages_1 = require("../utils/helper/constants/messages");
const couponSchema = new mongoose_1.default.Schema({
    couponCode: { type: String, required: [true, messages_1.MESSAGES.COUPON_CODE_IS_REQUIRED], unique: true },
    discount: { type: Number, required: true },
    couponType: { type: String, enum: Object.values(enum_1.CouponType), required: true },
    maxDiscount: { type: Number },
    minAmount: { type: Number, default: 0 },
    startDate: { type: Date, required: true },
    expiryDate: { type: Date, required: [true, messages_1.MESSAGES.EXPIRY_DATE_IS_REQUIRED] },
    isActive: { type: Boolean, default: true },
    usageLimit: { type: Number },
    usedCount: { type: Number, default: 0 },
    usedBy: [{ type: String }]
}, { timestamps: true, optimisticConcurrency: true });
exports.default = mongoose_1.default.model('Coupon', couponSchema);
//# sourceMappingURL=coupon.model.js.map