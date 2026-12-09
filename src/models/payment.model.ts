import mongoose from "mongoose";
import { PaymentStatus } from "../utils/helper/constants/enum";
import { MESSAGES } from "../utils/helper/constants/messages";

export interface IPayment extends mongoose.Document {
    orderId: mongoose.Types.ObjectId;
    transactionId: string;
    paymentIntentId?: string;
    paymentGateway: string;
    paymentMethod: string;
    paymentStatus: PaymentStatus;
    currency: string;
    paidAmount: number;
    paymentDate: Date;
    gatewayResponse?: Record<string, unknown>;
    createdAt: Date;
    updatedAt: Date;
}

const paymentSchema = new mongoose.Schema(
    {
        orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, index: true },
        transactionId: { type: String, required: true, unique: true },
        paymentIntentId: { type: String, index: true, sparse: true },
        paymentGateway: { type: String, required: true },
        paymentMethod: { type: String, required: [true, MESSAGES.PAYMENT_METHOD_IS_REQUIRED] },
        paymentStatus: {
            type: String,
            enum: Object.values(PaymentStatus),
            default: PaymentStatus.PENDING,
        },
        currency: { type: String, required: true, default: "USD" },
        paidAmount: { type: Number, required: true },
        paymentDate: { type: Date, required: true, default: Date.now },
        gatewayResponse: { type: mongoose.Schema.Types.Mixed },
    },
    { timestamps: true }
);

export default mongoose.model<IPayment>("Payment", paymentSchema);
