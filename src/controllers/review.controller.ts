import { Request, Response } from "express";
import catchAsync from "../utils/helper/catchAsync";
import { CreateReviewDto } from "../utils/dtos/review.dto";
import reviewServices from "../services/review.services";
import { MESSAGES } from "../utils/helper/constants/messages";
import { StatusCode } from "../utils/helper/constants/enum";

const addReview = catchAsync(async (req: Request, res: Response) => {
    const body: CreateReviewDto = { ...req.body };
    if (req.user) {
        body.userId = String(req.user._id);
    } else {
        body.guestUuid = req.cookies?.guestUuid as string | undefined;
    }
    const review = await reviewServices.addReview(body);
    res.status(StatusCode.CREATED).json({
        success: true,
        message: MESSAGES.REVIEW_ADDED_SUCCESSFULLY,
        data: review,
    });
});

const getAllReview = catchAsync(async (req: Request, res: Response) => {
    const allReviews = await reviewServices.getAllReview(Boolean(req.isAdmin));
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.ALL_REVIEWS_FETCHED_SUCCESSFULLY,
        data: allReviews,
    });
});

const getReviewById = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const reviewById = await reviewServices.getReviewById(_id as string);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.REVIEW_FETCHED_SUCCESSFULLY,
        data: reviewById,
    });
});

const getReviewsByProduct = catchAsync(async (req: Request, res: Response) => {
    const { productId } = req.params;
    const reviewsByProduct = await reviewServices.getReviewsByProduct(productId as string);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.PRODUCT_REVIEWS_FETCHED_SUCCESSFULLY,
        data: reviewsByProduct,
    });
});

const updateReview = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const userId = req.user?._id?.toString() || "";
    const guestUuid = req.cookies?.guestUuid as string | undefined;
    const updatedReview = await reviewServices.updateReview(_id as string, userId, {
        rating: req.body.rating,
        reviewDetail: req.body.reviewDetail,
        guestUuid,
    });
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.REVIEW_UPDATED_SUCCESSFULLY,
        data: updatedReview,
    });
});

const deleteReview = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const userId = req.user?._id?.toString() || "";
    const guestUuid = req.cookies?.guestUuid as string | undefined;
    const deletedReview = await reviewServices.deleteReview(_id as string, userId, guestUuid);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.REVIEW_DELETED_SUCCESSFULLY,
        data: deletedReview,
    });
});

const adminDeleteReview = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const deletedReview = await reviewServices.deleteReview(_id as string, undefined, undefined, true);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.REVIEW_DELETED_SUCCESSFULLY,
        data: deletedReview,
    });
});

export default {
    addReview,
    getAllReview,
    getReviewById,
    getReviewsByProduct,
    updateReview,
    deleteReview,
    adminDeleteReview,
};
