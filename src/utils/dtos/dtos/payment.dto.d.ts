export interface CreatePaymentDto {
    orderId: string;
    transactionId: string;
    paymentGateway: string;
    paymentMethod: string;
    paidAmount: number;
    currency?: string;
}
//# sourceMappingURL=payment.dto.d.ts.map