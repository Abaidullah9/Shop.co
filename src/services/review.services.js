"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const enum_1 = require("../utils/helper/constants/enum");
const AppError_1 = require("../utils/helper/AppError");
const review_model_1 = __importDefault(require("../models/review.model"));
const order_model_1 = __importDefault(require("../models/order.model"));
const messages_1 = require("../utils/helper/constants/messages");
const enum_2 = require("../utils/helper/constants/enum");
const addReview = async (reviewData) => {
    if (!reviewData.userId && !reviewData.guestUuid) {
        throw new AppError_1.AppError(messages_1.MESSAGES.USER_ID_OR_GUEST_UUID_REQUIRED, enum_1.StatusCode.BAD_REQUEST);
    }
    const query = { productId: reviewData.productId };
    if (reviewData.userId)
        query.userId = reviewData.userId;
    else if (reviewData.guestUuid)
        query.guestUuid = reviewData.guestUuid;
    const existingReview = await review_model_1.default.findOne(query);
    if (existingReview)
        throw new AppError_1.AppError(messages_1.MESSAGES.ALREADY_REVIEWED, enum_1.StatusCode.BAD_REQUEST);
    // Check if the user has actually ordered the product and the order is delivered
    const orderQuery = {
        "products.productId": reviewData.productId,
        orderStatus: enum_2.OrderStatus.DELIVERED
    };
    if (reviewData.userId)
        orderQuery.userId = reviewData.userId;
    else if (reviewData.guestUuid)
        orderQuery.guestUuid = reviewData.guestUuid;
    const hasOrdered = await order_model_1.default.findOne(orderQuery);
    if (!hasOrdered) {
        throw new AppError_1.AppError(messages_1.MESSAGES.REVIEW_PURCHASED_ONLY, enum_1.StatusCode.BAD_REQUEST);
    }
    const review = await review_model_1.default.create(reviewData);
    return review;
};
const getAllReview = async () => {
    const allReviews = await review_model_1.default.find().select("-guestUuid");
    return allReviews;
};
const getReviewById = async (_id) => {
    const reviewId = await review_model_1.default.findById(_id).select("-guestUuid");
    return reviewId;
};
const getReviewsByProduct = async (productId) => {
    const reviewsByProduct = await review_model_1.default.find({ productId }).populate("userId", "userName userEmail").select("-guestUuid");
    return reviewsByProduct;
};
const updateReview = async (_id, userId, updateData) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const existingReview = await review_model_1.default.findById(_id);
    if (!existingReview)
        throw new AppError_1.AppError(messages_1.MESSAGES.REVIEW_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    const isOwner = (existingReview.userId && existingReview.userId.toString() === userId) ||
        (existingReview.guestUuid && updateData.guestUuid && existingReview.guestUuid === updateData.guestUuid);
    if (!isOwner) {
        throw new AppError_1.AppError(messages_1.MESSAGES.UNAUTHORIZED_EDIT_REVIEW, enum_1.StatusCode.BAD_REQUEST);
    }
    Object.assign(existingReview, updateData);
    await existingReview.save();
    return existingReview;
};
const deleteReview = async (_id, userId, guestUuid) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const existingReview = await review_model_1.default.findById(_id);
    if (!existingReview)
        throw new AppError_1.AppError(messages_1.MESSAGES.REVIEW_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    const isOwner = (userId && existingReview.userId?.toString() === userId) ||
        (guestUuid && existingReview.guestUuid === guestUuid);
    if (!isOwner) {
        throw new AppError_1.AppError(messages_1.MESSAGES.UNAUTHORIZED_DELETE_REVIEW, enum_1.StatusCode.BAD_REQUEST);
    }
    const deletedReview = await review_model_1.default.findByIdAndDelete(_id);
    return deletedReview;
};
exports.default = {
    addReview,
    getAllReview,
    getReviewById,
    getReviewsByProduct,
    updateReview,
    deleteReview
};
//# sourceMappingURL=review.services.js.map