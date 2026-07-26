"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const enum_1 = require("../utils/helper/constants/enum");
const messages_1 = require("../utils/helper/constants/messages");
const productSchema = new mongoose_1.default.Schema({
    productName: { type: String, required: [true, messages_1.MESSAGES.PRODUCT_NAME_IS_REQUIRED] },
    slug: { type: String, unique: true },
    productImages: [
        {
            url: { type: String, required: true },
            colorId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: 'Color' },
            isPrimary: { type: Boolean, default: false },
        },
    ],
    categoryId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: 'Category', required: true },
    brandId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: 'Brand', required: true },
    averageRatings: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    productDescription: { type: String, required: [true, messages_1.MESSAGES.PRODUCT_DESCRIPTION_IS_REQUIRED] },
    isActive: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false },
    deactivatedDueToStock: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: false },
    style: [{ type: String, enum: Object.values(enum_1.DressStyle) }],
    totalSold: { type: Number, default: 0 },
}, { timestamps: true, optimisticConcurrency: true });
const slugify_1 = __importDefault(require("slugify"));
productSchema.pre('save', async function () {
    if (this.isModified('productName')) {
        let baseSlug = (0, slugify_1.default)(this.productName, { lower: true, strict: true });
        let slug = baseSlug;
        let counter = 1;
        // Loop to find a unique slug
        // Note: this.constructor returns the model
        const ProductModel = this.constructor;
        while (await ProductModel.exists({ slug, _id: { $ne: this._id } })) {
            slug = `${baseSlug}-${counter}`;
            counter++;
        }
        this.slug = slug;
    }
});
// Search and Performance Indexes
productSchema.index({ productName: 'text', productDescription: 'text' });
productSchema.index({ categoryId: 1 });
productSchema.index({ brandId: 1 });
productSchema.index({ isActive: 1, isDeleted: 1 });
productSchema.index({ createdAt: -1 });
exports.default = mongoose_1.default.model('Product', productSchema);
//# sourceMappingURL=product.model.js.map