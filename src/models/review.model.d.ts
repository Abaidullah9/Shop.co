import mongoose from "mongoose";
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
declare const reviewModel: IReviewModel;
export default reviewModel;
//# sourceMappingURL=review.model.d.ts.map