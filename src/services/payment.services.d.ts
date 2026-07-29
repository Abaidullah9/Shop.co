import { CreatePaymentDto } from "../utils/dtos/dtos/payment.dto";
import { PaymentStatus } from "../utils/helper/constants/enum";
import mongoose from "mongoose";
declare const addPayment: (paymentData: CreatePaymentDto) => Promise<mongoose.Document<unknown, {}, import("../models/payment.model").IPayment, {}, mongoose.DefaultSchemaOptions> & import("../models/payment.model").IPayment & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const getAllPayment: () => Promise<(mongoose.Document<unknown, {}, import("../models/payment.model").IPayment, {}, mongoose.DefaultSchemaOptions> & import("../models/payment.model").IPayment & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
})[]>;
declare const getPaymentById: (_id: string, userId: string, isAdminUser: boolean, uuid?: string) => Promise<mongoose.Document<unknown, {}, import("../models/payment.model").IPayment, {}, mongoose.DefaultSchemaOptions> & import("../models/payment.model").IPayment & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const updatePayment: (_id: string, updateData: Partial<CreatePaymentDto>) => Promise<mongoose.Document<unknown, {}, import("../models/payment.model").IPayment, {}, mongoose.DefaultSchemaOptions> & import("../models/payment.model").IPayment & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const deletePayment: (_id: string) => Promise<mongoose.Document<unknown, {}, import("../models/payment.model").IPayment, {}, mongoose.DefaultSchemaOptions> & import("../models/payment.model").IPayment & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const updateStatus: (_id: string, paymentStatus: PaymentStatus) => Promise<mongoose.Document<unknown, {}, import("../models/payment.model").IPayment, {}, mongoose.DefaultSchemaOptions> & import("../models/payment.model").IPayment & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const createCheckoutSession: (orderId: string, userId?: string, uuid?: string) => Promise<{
    url: string | null;
}>;
declare const verifyCheckoutSession: (transactionId: string, userId?: string, uuid?: string) => Promise<{
    paymentStatus: PaymentStatus;
    orderId: string | undefined;
    paidAmount: number;
}>;
declare const handleWebhook: (rawBody: Buffer, signature: string) => Promise<{
    received: boolean;
}>;
declare const _default: {
    addPayment: typeof addPayment;
    getAllPayment: typeof getAllPayment;
    getPaymentById: typeof getPaymentById;
    updatePayment: typeof updatePayment;
    deletePayment: typeof deletePayment;
    updateStatus: typeof updateStatus;
    createCheckoutSession: typeof createCheckoutSession;
    verifyCheckoutSession: typeof verifyCheckoutSession;
    handleWebhook: typeof handleWebhook;
};
export default _default;
//# sourceMappingURL=payment.services.d.ts.map