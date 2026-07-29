export interface ApiResponse<T> {
    success: boolean;
    message: string;
    data: T;
}
export interface PaginatedData<T> {
    products?: T[];
    totalItems: number;
    totalPages: number;
    currentPage?: number;
    limit?: number;
    hasNext?: boolean;
    hasPrev?: boolean;
    users?: T[];
    orders?: T[];
}
export type OrderStatus = "pending" | "processing" | "shipped" | "delivered" | "cancelled" | "returned";
export type PaymentStatus = "pending" | "success" | "failed" | "refunded";
export type PaymentMethod = "Stripe" | "COD" | "Cash on Delivery";
export type OrderPaymentStatus = "pending" | "paid" | "refunded";
export type DiscountType = "percentage" | "fixed";
export type SaleApplyOn = "product" | "category" | "brand" | "everything";
export interface User {
    _id: string;
    userName: string;
    userEmail: string;
    userRole: string | {
        _id: string;
        roleName: string;
    };
    userStatus: boolean;
    phoneNumber?: string;
    createdAt?: string;
    lastLogin?: string;
}
export interface Category {
    _id: string;
    categoryName: string;
    categoryImage?: string;
    categoryDescription?: string;
    isActive?: boolean;
    createdAt?: string;
}
export interface Brand {
    _id: string;
    brandName: string;
    brandImage?: string;
    brandDescription?: string;
    isActive?: boolean;
    createdAt?: string;
}
export interface Color {
    _id: string;
    colorName: string;
    productColorName?: string;
    hexCode: string;
}
export interface Size {
    _id: string;
    sizeName: string;
    displayOrder?: number;
}
export interface ProductImage {
    url: string;
    colorId?: string;
    isPrimary?: boolean;
}
export interface Product {
    _id: string;
    productName: string;
    productDescription?: string;
    productImages: ProductImage[];
    categoryId: string | Category;
    brandId: string | Brand;
    price?: number;
    originalPrice?: number;
    discountPercentage?: number;
    averageRatings?: number;
    ratingCount?: number;
    reviews?: Review[];
    variants?: ProductVariant[];
    isActive?: boolean;
    isNewArrival?: boolean;
    totalSold?: number;
    createdAt?: string;
    deactivatedDueToStock?: boolean;
}
export interface ProductVariant {
    _id: string;
    productId: string | Product;
    colorId: string | Color;
    sizeId: string | Size;
    stockQuantity: number;
    variantPrice: number;
    sku?: string;
    isActive?: boolean;
    deactivatedDueToStock?: boolean;
}
export interface CartItem {
    productId: string;
    productVariantStockId: string;
    productName: string;
    productImage: string;
    variantPrice: number;
    colorName: string;
    sizeName: string;
    quantityOrderedByUser: number;
    maxQuantity?: number;
}
export interface Cart {
    _id: string;
    userId?: string;
    guestUuid?: string;
    products: CartItem[];
    createdAt?: string;
}
export interface ShippingAddress {
    _id?: string;
    userName?: string;
    phone: string;
    street: string;
    city: string;
    state: string;
    country: string;
    zipcode: string;
    isDefault?: boolean;
}
export interface OrderProduct {
    productId: string | {
        _id: string;
        productName: string;
    };
    productVariantStockId: string;
    productName: string;
    productImage: string;
    variantPrice: number;
    colorName: string;
    sizeName: string;
    quantityOrderedByUser: number;
}
export interface Order {
    _id: string;
    userId?: string;
    guestUuid?: string;
    products: OrderProduct[];
    subtotal: number;
    totalDiscount: number;
    total: number;
    shippingAddress?: ShippingAddress;
    paymentMethod: PaymentMethod;
    paymentStatus: OrderPaymentStatus;
    orderStatus: OrderStatus;
    coupon?: {
        couponId: string;
        code: string;
        discount: number;
    };
    paymentIntentId?: string;
    isDeleted?: boolean;
    createdAt: string;
    updatedAt?: string;
}
export interface Coupon {
    _id: string;
    couponCode: string;
    couponType: DiscountType;
    discount: number;
    minAmount?: number;
    startDate?: string;
    expiryDate?: string;
    isActive: boolean;
    usedCount?: number;
    createdAt?: string;
}
export interface CouponValidationResult {
    couponCode: string;
    couponType: DiscountType;
    totalDiscount: number;
    discountValue: number;
}
export interface Review {
    _id: string;
    productId: string | {
        _id: string;
        productName: string;
    };
    userId?: string | {
        _id: string;
        userName: string;
    };
    rating: number;
    reviewDetail?: string;
    createdAt: string;
}
export interface Sale {
    _id: string;
    saleName: string;
    discountType: DiscountType;
    discountValue: number;
    applyOn: SaleApplyOn;
    startDate: string;
    endDate: string;
    productIds?: string[];
    isActive: boolean;
    createdAt?: string;
}
export interface Payment {
    _id: string;
    orderId: string;
    transactionId: string;
    paymentGateway: string;
    paymentMethod: string;
    paymentStatus: PaymentStatus;
    currency: string;
    paidAmount: number;
    paymentDate?: string;
}
export interface AnalyticsData {
    totalRevenue: number;
    totalOrders: number;
    totalProducts: number;
    totalUsers: number;
    recentOrders: Order[];
    revenueByDay?: {
        date: string;
        revenue: number;
    }[];
    topProducts?: {
        _id: string;
        productName: string;
        totalSold: number;
    }[];
}
export interface DashboardStats {
    totalOrders: number;
    totalRevenue: number;
    totalCustomers: number;
    totalProducts: number;
    ordersByStatus: Record<string, number>;
    recentOrders: Order[];
}
//# sourceMappingURL=types.d.ts.map