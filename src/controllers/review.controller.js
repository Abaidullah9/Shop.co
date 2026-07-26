"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const catchAsync_1 = __importDefault(require("../utils/helper/catchAsync"));
const review_services_1 = __importDefault(require("../services/review.services"));
const messages_1 = require("../utils/helper/constants/messages");
const enum_1 = require("../utils/helper/constants/enum");
const addReview = (0, catchAsync_1.default)(async (req, res) => {
    const body = req.body;
    if (req.user) {
        body.userId = String(req.user._id);
    }
    else {
        body.guestUuid = req.cookies?.guestUuid;
    }
    const review = await review_services_1.default.addReview(body);
    res.status(enum_1.StatusCode.CREATED).json({ success: true, message: messages_1.MESSAGES.REVIEW_ADDED_SUCCESSFULLY, data: review });
});
const getAllReview = (0, catchAsync_1.default)(async (req, res) => {
    const allReviews = await review_services_1.default.getAllReview();
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ALL_REVIEWS_FETCHED_SUCCESSFULLY, data: allReviews });
});
const getReviewById = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const reviewById = await review_services_1.default.getReviewById(_id);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.REVIEW_FETCHED_SUCCESSFULLY, data: reviewById });
});
const getReviewsByProduct = (0, catchAsync_1.default)(async (req, res) => {
    const { productId } = req.params;
    const reviewsByProduct = await review_services_1.default.getReviewsByProduct(productId);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.PRODUCT_REVIEWS_FETCHED_SUCCESSFULLY, data: reviewsByProduct });
});
const updateReview = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const userId = req.user?._id?.toString() || "";
    const guestUuid = req.cookies?.guestUuid;
    const updateData = req.body;
    updateData.guestUuid = guestUuid; // override any client provided value
    const updatedReview = await review_services_1.default.updateReview(_id, userId, updateData);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.REVIEW_UPDATED_SUCCESSFULLY, data: updatedReview });
});
const deleteReview = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const userId = req.user?._id?.toString() || "";
    const guestUuid = req.cookies?.guestUuid;
    const deletedReview = await review_services_1.default.deleteReview(_id, userId, guestUuid);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.REVIEW_DELETED_SUCCESSFULLY, data: deletedReview });
});
exports.default = {
    addReview,
    getAllReview,
    getReviewById,
    getReviewsByProduct,
    updateReview,
    deleteReview
};
//# sourceMappingURL=review.controller.js.map