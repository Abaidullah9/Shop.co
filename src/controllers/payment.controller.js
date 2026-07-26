"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const catchAsync_1 = __importDefault(require("../utils/helper/catchAsync"));
const payment_services_1 = __importDefault(require("../services/payment.services"));
const messages_1 = require("../utils/helper/constants/messages");
const enum_1 = require("../utils/helper/constants/enum");
const AppError_1 = require("../utils/helper/AppError");
const role_model_1 = __importDefault(require("../models/role.model"));
const addPayment = (0, catchAsync_1.default)(async (req, res) => {
    const body = req.body;
    const addedPayment = await payment_services_1.default.addPayment(body);
    res.status(enum_1.StatusCode.CREATED).json({ success: true, message: messages_1.MESSAGES.PAYMENT_ADDED_SUCCESSFULLY, data: addedPayment });
});
const getAllPayment = (0, catchAsync_1.default)(async (req, res) => {
    const allPayments = await payment_services_1.default.getAllPayment();
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ALL_PAYMENTS_FETCHED_SUCCESSFULLY, data: allPayments });
});
const getPaymentById = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const userId = req.user ? String(req.user._id) : "";
    let isAdminUser = false;
    if (req.user) {
        const role = await role_model_1.default.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin") {
            isAdminUser = true;
        }
    }
    const uuid = req.cookies?.guestUuid;
    const paymentById = await payment_services_1.default.getPaymentById(_id, userId, isAdminUser, uuid);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.PAYMENT_FETCHED_SUCCESSFULLY, data: paymentById });
});
const updatePayment = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const updateData = req.body;
    const updatedPayment = await payment_services_1.default.updatePayment(_id, updateData);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.PAYMENT_UPDATED_SUCCESSFULLY, data: updatedPayment });
});
const deletePayment = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const deletedPayment = await payment_services_1.default.deletePayment(_id);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.PAYMENT_DELETED_SUCCESSFULLY, data: deletedPayment });
});
const updateStatus = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const { status } = req.body;
    const updatedPayment = await payment_services_1.default.updateStatus(_id, status);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.PAYMENT_STATUS_UPDATED_SUCCESSFULLY, data: updatedPayment });
});
const createCheckoutSession = (0, catchAsync_1.default)(async (req, res) => {
    const { orderId } = req.body;
    const userId = req.user?._id?.toString() || "";
    const uuid = req.cookies?.guestUuid;
    const result = await payment_services_1.default.createCheckoutSession(orderId, userId, uuid);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: "Checkout session created", data: result });
});
const verifyCheckoutSession = (0, catchAsync_1.default)(async (req, res) => {
    const transactionId = req.params.transactionId;
    const userId = req.user?._id?.toString() || "";
    const uuid = req.cookies?.guestUuid;
    if (!transactionId)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const result = await payment_services_1.default.verifyCheckoutSession(transactionId, userId, uuid);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: "Session verified", data: result });
});
const webhook = async (req, res) => {
    try {
        const signature = req.headers["stripe-signature"];
        const rawBody = req.rawBody;
        if (!rawBody) {
            return res.status(400).send('Webhook Error: Missing raw body');
        }
        const result = await payment_services_1.default.handleWebhook(rawBody, signature);
        res.status(enum_1.StatusCode.OK).json(result);
    }
    catch (err) {
        res.status(400).send(`Webhook Error: ${err instanceof Error ? err.message : String(err)}`);
    }
};
exports.default = {
    addPayment,
    getAllPayment,
    getPaymentById,
    updatePayment,
    deletePayment,
    updateStatus,
    createCheckoutSession,
    verifyCheckoutSession,
    webhook
};
//# sourceMappingURL=payment.controller.js.map