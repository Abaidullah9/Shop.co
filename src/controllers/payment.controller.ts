import { Request, Response } from "express";
import catchAsync from "../utils/helper/catchAsync";
import { CreatePaymentDto } from "../utils/dtos/dtos/payment.dto";
import paymentServices from "../services/payment.services";
import { MESSAGES } from "../utils/helper/constants/messages";
import { StatusCode } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import roleModel from "../models/role.model";

const addPayment = catchAsync(async (req: Request, res: Response) => {
    const body: CreatePaymentDto = req.body;
    const addedPayment = await paymentServices.addPayment(body);
    res.status(StatusCode.CREATED).json({ success: true, message: MESSAGES.PAYMENT_ADDED_SUCCESSFULLY, data: addedPayment });
});

const getAllPayment = catchAsync(async (req: Request, res: Response) => {
    const allPayments = await paymentServices.getAllPayment();
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ALL_PAYMENTS_FETCHED_SUCCESSFULLY, data: allPayments });
});

const getPaymentById = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const userId = req.user ? String(req.user._id) : "";
    let isAdminUser = false;
    if (req.user) {
        const role = await roleModel.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin") {
            isAdminUser = true;
        }
    }
    const uuid = req.cookies?.guestUuid;
    const paymentById = await paymentServices.getPaymentById(_id as string, userId, isAdminUser, uuid);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.PAYMENT_FETCHED_SUCCESSFULLY, data: paymentById });
});

const updatePayment = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const updateData = req.body;
    const updatedPayment = await paymentServices.updatePayment(_id as string, updateData);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.PAYMENT_UPDATED_SUCCESSFULLY, data: updatedPayment });
});

const deletePayment = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const deletedPayment = await paymentServices.deletePayment(_id as string);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.PAYMENT_DELETED_SUCCESSFULLY, data: deletedPayment });
});

const updateStatus = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const { status } = req.body;
    const updatedPayment = await paymentServices.updateStatus(_id as string, status);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.PAYMENT_STATUS_UPDATED_SUCCESSFULLY, data: updatedPayment });
});

const createCheckoutSession = catchAsync(async (req: Request, res: Response) => {
    const { orderId } = req.body;
    const userId = req.user?._id?.toString() || "";
    const uuid = req.cookies?.guestUuid;
    const result = await paymentServices.createCheckoutSession(orderId, userId, uuid);
    res.status(StatusCode.OK).json({ success: true, message: "Checkout session created", data: result });
});

const verifyCheckoutSession = catchAsync(async (req: Request, res: Response) => {
    const transactionId = req.params.transactionId as string;
    const userId = req.user?._id?.toString() || "";
    const uuid = req.cookies?.guestUuid;
    if (!transactionId) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    const result = await paymentServices.verifyCheckoutSession(transactionId, userId, uuid);
    res.status(StatusCode.OK).json({ success: true, message: "Session verified", data: result });
});

const webhook = async (req: Request, res: Response) => {
    try {
        const signature = req.headers["stripe-signature"] as string;
        const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;
        if (!rawBody) {
            return res.status(400).send('Webhook Error: Missing raw body');
        }
        const result = await paymentServices.handleWebhook(rawBody, signature);
        res.status(StatusCode.OK).json(result);
    } catch (err: unknown) {
        res.status(400).send(`Webhook Error: ${err instanceof Error ? err.message : String(err)}`);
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
    webhook
}

