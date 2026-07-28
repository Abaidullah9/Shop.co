import { StatusCode } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import reviewModel from "../models/review.model";
import orderModel from "../models/order.model";
import { CreateReviewDto } from "../utils/dtos/dtos/review.dto";
import { MESSAGES } from "../utils/helper/constants/messages";
import { OrderStatus } from "../utils/helper/constants/enum";

const addReview = async (reviewData: CreateReviewDto) => {
    if (!reviewData.userId && !reviewData.guestUuid) {
        throw new AppError(MESSAGES.USER_ID_OR_GUEST_UUID_REQUIRED, StatusCode.BAD_REQUEST);
    }

    const query: any = { productId: reviewData.productId };
    if (reviewData.userId) query.userId = reviewData.userId;
    else if (reviewData.guestUuid) query.guestUuid = reviewData.guestUuid;

    const existingReview = await reviewModel.findOne(query);
    if (existingReview) throw new AppError(MESSAGES.ALREADY_REVIEWED, StatusCode.BAD_REQUEST);

    // Check if the user has actually ordered the product and the order is delivered
    const orderQuery: any = {
        "products.productId": reviewData.productId,
        orderStatus: OrderStatus.DELIVERED
    };
    if (reviewData.userId) orderQuery.userId = reviewData.userId;
    else if (reviewData.guestUuid) orderQuery.guestUuid = reviewData.guestUuid;

    const hasOrdered = await orderModel.findOne(orderQuery);

    if (!hasOrdered) {
        throw new AppError(MESSAGES.REVIEW_PURCHASED_ONLY, StatusCode.BAD_REQUEST);
    }

    const review = await reviewModel.create(reviewData);
    return review;
}

const getAllReview = async () => {
    const allReviews = await reviewModel.find()
        .populate("productId", "productName")
        .populate("userId", "userName userEmail")
        .select("-guestUuid");
    return allReviews;  
}

const getReviewById = async (_id: string) => {
    const reviewId = await reviewModel.findById(_id).select("-guestUuid");
    return reviewId;
}

const getReviewsByProduct = async (productId: string) => {
    const reviewsByProduct = await reviewModel.find({ productId }).populate("userId", "userName userEmail").select("-guestUuid");
    return reviewsByProduct;
}

const updateReview = async (_id: string, userId: string, updateData: Partial<CreateReviewDto>) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    const existingReview = await reviewModel.findById(_id);
    if (!existingReview) throw new AppError(MESSAGES.REVIEW_NOT_FOUND, StatusCode.NOT_FOUND);

    const isOwner = (existingReview.userId && existingReview.userId.toString() === userId) ||
                    (existingReview.guestUuid && updateData.guestUuid && existingReview.guestUuid === updateData.guestUuid);

    if (!isOwner) {
        throw new AppError(MESSAGES.UNAUTHORIZED_EDIT_REVIEW, StatusCode.BAD_REQUEST);
    }
    
    Object.assign(existingReview, updateData);
    await existingReview.save();
    return existingReview;
}

const deleteReview = async (_id: string, userId?: string, guestUuid?: string, isAdmin: boolean = false) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    const existingReview = await reviewModel.findById(_id);
    if (!existingReview) throw new AppError(MESSAGES.REVIEW_NOT_FOUND, StatusCode.NOT_FOUND);

    // Admins can delete any review; regular users can only delete their own
    if (!isAdmin) {
        const isOwner = (userId && existingReview.userId?.toString() === userId) ||
                        (guestUuid && existingReview.guestUuid === guestUuid);
        if (!isOwner) {
            throw new AppError(MESSAGES.UNAUTHORIZED_DELETE_REVIEW, StatusCode.BAD_REQUEST);
        }
    }
    
    const deletedReview = await reviewModel.findByIdAndDelete(_id);
    return deletedReview;
}

export default {
    addReview,
    getAllReview,
    getReviewById,
    getReviewsByProduct,
    updateReview,
    deleteReview
}

