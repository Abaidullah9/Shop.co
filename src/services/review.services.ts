import { StatusCode, OrderStatus } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import reviewModel from "../models/review.model";
import orderModel from "../models/order.model";
import { CreateReviewDto } from "../utils/dtos/review.dto";
import { MESSAGES } from "../utils/helper/constants/messages";
import { validateObjectId } from "../utils/helper/helper.functions";

const addReview = async (reviewData: CreateReviewDto) => {
    if (!reviewData.userId && !reviewData.guestUuid) {
        throw new AppError(MESSAGES.USER_ID_OR_GUEST_UUID_REQUIRED, StatusCode.BAD_REQUEST);
    }

    const query: Record<string, unknown> = { productId: reviewData.productId };
    if (reviewData.userId) query.userId = reviewData.userId;
    else if (reviewData.guestUuid) query.guestUuid = reviewData.guestUuid;

    const existingReview = await reviewModel.findOne(query);
    if (existingReview) throw new AppError(MESSAGES.ALREADY_REVIEWED, StatusCode.CONFLICT);

    const orderQuery: Record<string, unknown> = {
        "products.productId": reviewData.productId,
        orderStatus: OrderStatus.DELIVERED,
        isDeleted: false,
    };
    if (reviewData.userId) orderQuery.userId = reviewData.userId;
    else if (reviewData.guestUuid) orderQuery.guestUuid = reviewData.guestUuid;

    const hasOrdered = await orderModel.findOne(orderQuery);
    if (!hasOrdered) {
        throw new AppError(MESSAGES.REVIEW_PURCHASED_ONLY, StatusCode.BAD_REQUEST);
    }

    return reviewModel.create(reviewData);
};

const getAllReview = async (isAdmin = false) => {
    return reviewModel
        .find()
        .populate("productId", "productName")
        .populate("userId", isAdmin ? "userName userEmail" : "userName")
        .select("-guestUuid")
        .sort({ createdAt: -1 });
};

const getReviewById = async (_id: string) => {
    validateObjectId(_id, "review ID");
    return reviewModel.findById(_id).populate("userId", "userName").select("-guestUuid");
};

const getReviewsByProduct = async (productId: string) => {
    validateObjectId(productId, "product ID");
    return reviewModel
        .find({ productId })
        .populate("userId", "userName")
        .select("-guestUuid")
        .sort({ createdAt: -1 });
};

const updateReview = async (
    _id: string,
    userId: string,
    updateData: { rating?: number; reviewDetail?: string; guestUuid?: string }
) => {
    validateObjectId(_id, "review ID");

    const existingReview = await reviewModel.findById(_id).select("+guestUuid");
    if (!existingReview) throw new AppError(MESSAGES.REVIEW_NOT_FOUND, StatusCode.NOT_FOUND);

    const isOwner = Boolean(
        (existingReview.userId && userId && existingReview.userId.toString() === userId) ||
            (existingReview.guestUuid && updateData.guestUuid && existingReview.guestUuid === updateData.guestUuid)
    );

    if (!isOwner) {
        throw new AppError(MESSAGES.UNAUTHORIZED_EDIT_REVIEW, StatusCode.FORBIDDEN);
    }

    // Explicitly pick editable fields to prevent mass assignment of productId/userId
    if (updateData.rating !== undefined) existingReview.rating = updateData.rating;
    if (updateData.reviewDetail !== undefined) existingReview.reviewDetail = updateData.reviewDetail;

    await existingReview.save();
    return reviewModel.findById(_id).populate("userId", "userName").select("-guestUuid");
};

const deleteReview = async (_id: string, userId?: string, guestUuid?: string, isAdmin = false) => {
    validateObjectId(_id, "review ID");

    const existingReview = await reviewModel.findById(_id).select("+guestUuid");
    if (!existingReview) throw new AppError(MESSAGES.REVIEW_NOT_FOUND, StatusCode.NOT_FOUND);

    if (!isAdmin) {
        const isOwner = Boolean(
            (userId && existingReview.userId?.toString() === userId) ||
                (guestUuid && existingReview.guestUuid === guestUuid)
        );
        if (!isOwner) {
            throw new AppError(MESSAGES.UNAUTHORIZED_DELETE_REVIEW, StatusCode.FORBIDDEN);
        }
    }

    return reviewModel.findByIdAndDelete(_id).select("-guestUuid");
};

export default {
    addReview,
    getAllReview,
    getReviewById,
    getReviewsByProduct,
    updateReview,
    deleteReview,
};
