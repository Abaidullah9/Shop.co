export interface CreateOrderDto {
    shippingAddress: {
        userName: string;
        phone: string;
        street: string;
        city: string;
        state: string;
        country: string;
        zipcode: string;
    };
    couponCode?: string;
    paymentMethod: string;
    idempotencyKey?: string;
}
//# sourceMappingURL=order.dto.d.ts.map