"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const enum_1 = require("../utils/helper/constants/enum");
const messages_1 = require("../utils/helper/constants/messages");
const paymentSchema = new mongoose_1.default.Schema({
    orderId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: 'Order', required: true },
    transactionId: { type: String, required: true },
    paymentGateway: { type: String, required: true },
    paymentMethod: { type: String, required: [true, messages_1.MESSAGES.PAYMENT_METHOD_IS_REQUIRED] },
    paymentStatus: { type: String, enum: Object.values(enum_1.PaymentStatus), default: enum_1.PaymentStatus.PENDING },
    currency: { type: String, required: true, default: 'USD' },
    paidAmount: { type: Number, required: true },
    paymentDate: { type: Date, required: true, default: Date.now },
    gatewayResponse: { type: mongoose_1.default.Schema.Types.Mixed },
}, { timestamps: true });
exports.default = mongoose_1.default.model('Payment', paymentSchema);
//# sourceMappingURL=payment.model.js.map