"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const messages_1 = require("../utils/helper/constants/messages");
const productVariantSchema = new mongoose_1.default.Schema({
    productId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: 'Product', required: true },
    colorId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: 'Color', required: true },
    sizeId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: 'Size', required: true },
    sku: { type: String, required: [true, messages_1.MESSAGES.SKU_IS_REQUIRED], unique: true },
    variantPrice: { type: Number, required: true },
    stockQuantity: { type: Number, required: true, default: 0 },
    isActive: { type: Boolean, default: true },
    deactivatedDueToStock: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
}, { timestamps: true, optimisticConcurrency: true });
// Prevent duplicate variant combinations for active products
productVariantSchema.index({ productId: 1, colorId: 1, sizeId: 1 }, { unique: true, partialFilterExpression: { isDeleted: false } });
exports.default = mongoose_1.default.model('ProductVariant', productVariantSchema);
//# sourceMappingURL=productVariant.model.js.map