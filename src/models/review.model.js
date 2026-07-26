"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const messages_1 = require("../utils/helper/constants/messages");
const product_model_1 = __importDefault(require("./product.model"));
const reviewSchema = new mongoose_1.default.Schema({
    userId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: 'User' },
    guestUuid: { type: String },
    productId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: 'Product', required: true },
    rating: { type: Number, required: [true, messages_1.MESSAGES.RATING_IS_REQUIRED], min: 1, max: 5 },
    reviewDetail: { type: String },
}, { timestamps: true });
reviewSchema.statics.calculateAverageRating = async function (productId) {
    const stats = await this.aggregate([
        { $match: { productId } },
        {
            $group: {
                _id: '$productId',
                ratingCount: { $sum: 1 },
                averageRatings: { $avg: '$rating' }
            }
        }
    ]);
    if (stats.length > 0) {
        await product_model_1.default.findByIdAndUpdate(productId, {
            ratingCount: stats[0].ratingCount,
            averageRatings: Math.round(stats[0].averageRatings * 10) / 10
        });
    }
    else {
        await product_model_1.default.findByIdAndUpdate(productId, {
            ratingCount: 0,
            averageRatings: 0
        });
    }
};
reviewSchema.post('save', async function () {
    try {
        await this.constructor.calculateAverageRating(this.productId);
    }
    catch (error) {
        console.error('Error calculating average rating after save:', error);
    }
});
reviewSchema.post('findOneAndDelete', async function (doc) {
    if (doc) {
        await doc.constructor.calculateAverageRating(doc.productId);
    }
});
const reviewModel = mongoose_1.default.model('Review', reviewSchema);
exports.default = reviewModel;
//# sourceMappingURL=review.model.js.map