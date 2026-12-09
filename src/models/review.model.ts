import mongoose from "mongoose";
import { MESSAGES } from "../utils/helper/constants/messages";
import productModel from "./product.model";
import logger from "../utils/helper/logger";

export interface IReview extends mongoose.Document {
    userId?: mongoose.Types.ObjectId;
    guestUuid?: string;
    productId: mongoose.Types.ObjectId;
    rating: number;
    reviewDetail: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface IReviewModel extends mongoose.Model<IReview> {
    calculateAverageRating(productId: mongoose.Types.ObjectId): Promise<void>;
}

const reviewSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        guestUuid: { type: String, select: false },
        productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
        rating: { type: Number, required: [true, MESSAGES.RATING_IS_REQUIRED], min: 1, max: 5 },
        reviewDetail: { type: String },
    },
    { timestamps: true }
);

reviewSchema.index({ productId: 1, createdAt: -1 });
reviewSchema.index({ userId: 1 });
reviewSchema.index(
    { productId: 1, userId: 1 },
    { unique: true, partialFilterExpression: { userId: { $exists: true } } }
);
reviewSchema.index(
    { productId: 1, guestUuid: 1 },
    { unique: true, partialFilterExpression: { guestUuid: { $exists: true, $type: "string" } } }
);

reviewSchema.statics.calculateAverageRating = async function (productId: mongoose.Types.ObjectId) {
    const stats = await this.aggregate([
        { $match: { productId } },
        {
            $group: {
                _id: "$productId",
                ratingCount: { $sum: 1 },
                averageRatings: { $avg: "$rating" },
            },
        },
    ]);

    if (stats.length > 0) {
        await productModel.findByIdAndUpdate(productId, {
            ratingCount: stats[0].ratingCount,
            averageRatings: Math.round(stats[0].averageRatings * 10) / 10,
        });
    } else {
        await productModel.findByIdAndUpdate(productId, {
            ratingCount: 0,
            averageRatings: 0,
        });
    }
};

reviewSchema.post("save", async function () {
    try {
        await (this.constructor as IReviewModel).calculateAverageRating(this.productId);
    } catch (error) {
        logger.error("Error calculating average rating after save:", error);
    }
});

reviewSchema.post("findOneAndDelete", async function (doc) {
    if (doc) {
        try {
            await (doc.constructor as IReviewModel).calculateAverageRating(doc.productId);
        } catch (error) {
            logger.error("Error calculating average rating after delete:", error);
        }
    }
});

const reviewModel = mongoose.model<IReview, IReviewModel>("Review", reviewSchema);
export default reviewModel;
