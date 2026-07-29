"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const cartSchema = new mongoose_1.default.Schema({
    userId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: 'User', default: null },
    uuid: { type: String, default: null },
    expireAt: { type: Date, index: { expireAfterSeconds: 0 } },
    products: [
        {
            productId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: 'Product', required: true },
            productVariantStockId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: 'ProductVariant', required: true },
            productName: { type: String, required: true },
            productImage: { type: String, required: true },
            colorName: { type: String, required: true },
            sizeName: { type: String, required: true },
            variantPrice: { type: Number, required: true },
            quantityOrderedByUser: { type: Number, required: true },
            subtotal: { type: Number, required: true },
        },
    ],
}, { timestamps: true });
exports.default = mongoose_1.default.model('Cart', cartSchema);
//# sourceMappingURL=cart.model.js.map