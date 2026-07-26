"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const enum_1 = require("../utils/helper/constants/enum");
const messages_1 = require("../utils/helper/constants/messages");
const saleSchema = new mongoose_1.default.Schema({
    saleName: { type: String, required: [true, messages_1.MESSAGES.SALE_NAME_IS_REQUIRED] },
    saleDescription: { type: String },
    discountType: { type: String, enum: Object.values(enum_1.DiscountType), required: true },
    discountValue: { type: Number, required: true },
    applyOn: { type: String, enum: Object.values(enum_1.ApplyOnType), required: true },
    productIds: [{ type: mongoose_1.default.Schema.Types.ObjectId, ref: 'Product' }],
    categoryIds: [{ type: mongoose_1.default.Schema.Types.ObjectId, ref: 'Category' }],
    brandIds: [{ type: mongoose_1.default.Schema.Types.ObjectId, ref: 'Brand' }],
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    isActive: { type: Boolean, default: true },
}, { timestamps: true });
exports.default = mongoose_1.default.model('Sale', saleSchema);
//# sourceMappingURL=sale.model.js.map