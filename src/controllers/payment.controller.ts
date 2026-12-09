import { Request, Response } from "express";
import catchAsync from "../utils/helper/catchAsync";
import { CreatePaymentDto } from "../utils/dtos/payment.dto";
import paymentServices from "../services/payment.services";
import { MESSAGES } from "../utils/helper/constants/messages";
import { StatusCode } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";

const addPayment = catchAsync(async (req: Request, res: Response) => {
    const body: CreatePaymentDto = req.body;
    const addedPayment = await paymentServices.addPayment(body);
    res.status(StatusCode.CREATED).json({
        success: true,
        message: MESSAGES.PAYMENT_ADDED_SUCCESSFULLY,
        data: addedPayment,
    });
});

const getAllPayment = catchAsync(async (req: Request, res: Response) => {
    const allPayments = await paymentServices.getAllPayment(req.query as { page?: string; limit?: string });
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.ALL_PAYMENTS_FETCHED_SUCCESSFULLY,
        data: allPayments,
    });
});

const getPaymentById = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const userId = req.user ? String(req.user._id) : "";
    const uuid = req.cookies?.guestUuid as string | undefined;
    const paymentById = await paymentServices.getPaymentById(_id as string, userId, Boolean(req.isAdmin), uuid);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.PAYMENT_FETCHED_SUCCESSFULLY,
        data: paymentById,
    });
});

const updatePayment = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const updatedPayment = await paymentServices.updatePayment(_id as string, req.body);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.PAYMENT_UPDATED_SUCCESSFULLY,
        data: updatedPayment,
    });
});

const deletePayment = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const deletedPayment = await paymentServices.deletePayment(_id as string);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.PAYMENT_DELETED_SUCCESSFULLY,
        data: deletedPayment,
    });
});

const updateStatus = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const { status } = req.body;
    const updatedPayment = await paymentServices.updateStatus(_id as string, status);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.PAYMENT_STATUS_UPDATED_SUCCESSFULLY,
        data: updatedPayment,
    });
});

const createCheckoutSession = catchAsync(async (req: Request, res: Response) => {
    const { orderId } = req.body;
    const userId = req.user?._id?.toString() || "";
    const uuid = req.cookies?.guestUuid as string | undefined;
    const result = await paymentServices.createCheckoutSession(orderId, userId, uuid);
    res.status(StatusCode.OK).json({ success: true, message: "Checkout session created", data: result });
});

const verifyCheckoutSession = catchAsync(async (req: Request, res: Response) => {
    const transactionId = req.params.transactionId as string;
    const userId = req.user?._id?.toString() || "";
    const uuid = req.cookies?.guestUuid as string | undefined;
    if (!transactionId) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    const result = await paymentServices.verifyCheckoutSession(transactionId, userId, uuid);
    res.status(StatusCode.OK).json({ success: true, message: "Session verified", data: result });
});

const webhook = async (req: Request, res: Response) => {
    try {
        const signature = req.headers["stripe-signature"] as string;
        const rawBody = req.rawBody;
        if (!rawBody || !signature) {
            return res.status(StatusCode.BAD_REQUEST).send("Webhook Error: Missing raw body or signature");
        }
        const result = await paymentServices.handleWebhook(rawBody, signature);
        res.status(StatusCode.OK).json(result);
    } catch (err: unknown) {
        res
            .status(StatusCode.BAD_REQUEST)
            .send(`Webhook Error: ${err instanceof Error ? err.message : String(err)}`);
    }
};

export default {
    addPayment,
    getAllPayment,
    getPaymentById,
    updatePayment,
    deletePayment,
    updateStatus,
    createCheckoutSession,
    verifyCheckoutSession,
    webhook,
};
