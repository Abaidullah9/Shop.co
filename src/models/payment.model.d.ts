import mongoose from "mongoose";
import { PaymentStatus } from '../utils/helper/constants/enum';
export interface IPayment extends mongoose.Document {
    orderId: mongoose.Types.ObjectId;
    transactionId: string;
    paymentGateway: string;
    paymentMethod: string;
    paymentStatus: PaymentStatus;
    currency: string;
    paidAmount: number;
    paymentDate: Date;
    gatewayResponse?: object;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<IPayment, {}, {}, {}, mongoose.Document<unknown, {}, IPayment, {}, mongoose.DefaultSchemaOptions> & IPayment & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IPayment>;
export default _default;
//# sourceMappingURL=payment.model.d.ts.map