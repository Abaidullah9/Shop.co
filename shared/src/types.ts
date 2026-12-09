// ═══════════════════════════════════════════════════════════
//  API RESPONSE & DOMAIN TYPES
//  Single source of truth shared between backend and frontend.
// ═══════════════════════════════════════════════════════════

// ── Generic API Wrapper ──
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

// ── Enums ──
export type OrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "returned";
export type PaymentStatus = "pending" | "success" | "failed" | "refunded";
export type PaymentMethod = "Stripe" | "COD" | "Cash on Delivery";
export type OrderPaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type DiscountType = "percentage" | "fixed";
export type SaleApplyOn = "product" | "category" | "brand" | "everything";

/** Allowed order status transitions (shared across admin UI and backend). */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered", "cancelled"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};

/** Allowed manual payment status transitions for Cash on Delivery (COD) orders. */
export const COD_PAYMENT_TRANSITIONS: Record<OrderPaymentStatus, OrderPaymentStatus[]> = {
  pending: ["paid", "failed"],
  failed: ["pending", "paid"],
  paid: ["refunded"],
  refunded: [],
};

export const isCodPaymentMethod = (method?: string): boolean => {
  const normalized = (method || "").trim().toUpperCase();
  return normalized === "COD" || normalized === "CASH ON DELIVERY";
};

// ── Role ──
export interface Role {
  _id: string;
  roleName: string;
  roleDescription?: string;
  roleStatus?: boolean;
}

// ── User ──
export interface User {
  _id: string;
  userName: string;
  userEmail: string;
  userRole: string | Role;
  userStatus: boolean;
  phoneNumber?: string | null;
  createdAt?: string;
  lastLogin?: string;
}

// ── Category ──
export interface Category {
  _id: string;
  categoryName: string;
  categoryImage?: string;
  categoryDescription?: string;
  isActive?: boolean;
  createdAt?: string;
}

// ── Brand ──
export interface Brand {
  _id: string;
  brandName: string;
  brandImage?: string;
  brandDescription?: string;
  isActive?: boolean;
  createdAt?: string;
}

// ── Color ──
export interface Color {
  _id: string;
  colorName?: string;
  productColorName?: string;
  hexCode: string;
}

// ── Size ──
export interface Size {
  _id: string;
  sizeName: string;
  displayOrder?: number;
  isActive?: boolean;
}

// ── Product Image ──
export interface ProductImage {
  _id?: string;
  url: string;
  colorId?: string;
  isPrimary?: boolean;
}

// ── Product ──
export interface Product {
  _id: string;
  productName: string;
  slug?: string;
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
  totalStock?: number;
  isActive?: boolean;
  isNewArrival?: boolean;
  totalSold?: number;
  createdAt?: string;
  deactivatedDueToStock?: boolean;
}

// ── Product Variant ──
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

// ── Cart Item ──
export interface CartItem {
  productId: string | Product;
  productVariantStockId: string | ProductVariant;
  productName: string;
  productImage: string;
  variantPrice: number;
  originalPrice?: number;
  saleDiscount?: number;
  colorName: string;
  sizeName: string;
  quantityOrderedByUser: number;
  maxQuantity?: number;
}

// ── Cart ──
export interface Cart {
  _id: string;
  userId?: string;
  uuid?: string;
  guestUuid?: string;
  products: CartItem[];
  subtotal?: number;
  createdAt?: string;
}

// ── Shipping Address ──
export interface ShippingAddress {
  _id?: string;
  userId?: string;
  userName?: string;
  phone?: string;
  street: string;
  city: string;
  state?: string;
  country: string;
  zipcode?: string;
  email?: string;
  isDefault?: boolean;
}

// ── Order Product ──
export interface OrderProduct {
  productId: string | { _id: string; productName: string };
  productVariantStockId: string;
  productName: string;
  productImage: string;
  originalPrice?: number;
  saleDiscount?: number;
  variantPrice: number;
  colorName: string;
  sizeName: string;
  quantityOrderedByUser: number;
  subtotal?: number;
}

// ── Order ──
export interface Order {
  _id: string;
  userId?: string | { _id: string; userName: string; userEmail?: string } | null;
  guestUuid?: string;
  products: OrderProduct[];
  subtotal: number;
  tax?: number;
  shippingFee?: number;
  discountFromSales?: number;
  totalDiscount: number;
  total: number;
  shippingAddress?: ShippingAddress;
  paymentMethod: PaymentMethod;
  paymentStatus: OrderPaymentStatus;
  orderStatus: OrderStatus;
  adminNote?: string;
  coupon?: {
    couponId?: string | null;
    couponCode?: string;
    couponDiscount?: number;
    code?: string;
    discount?: number;
  };
  paymentIntentId?: string;
  isDeleted?: boolean;
  createdAt: string;
  updatedAt?: string;
}

// ── Coupon ──
export interface Coupon {
  _id: string;
  couponCode: string;
  couponType: DiscountType;
  discount: number;
  minAmount?: number;
  usageLimit?: number;
  startDate?: string;
  expiryDate?: string;
  isActive: boolean;
  usedCount?: number;
  createdAt?: string;
}

// ── Coupon Validation Result ──
export interface CouponValidationResult {
  couponCode: string;
  couponType: DiscountType;
  totalDiscount: number;
  discountValue: number;
}

// ── Review ──
export interface Review {
  _id: string;
  productId: string | { _id: string; productName: string };
  userId?: string | { _id: string; userName: string; userEmail?: string };
  rating: number;
  reviewDetail?: string;
  createdAt: string;
}

// ── Sale ──
export interface Sale {
  _id: string;
  saleName: string;
  saleDescription?: string;
  discountType: DiscountType;
  discountValue: number;
  applyOn: SaleApplyOn;
  startDate: string;
  endDate: string;
  productIds?: string[];
  categoryIds?: string[];
  brandIds?: string[];
  isActive: boolean;
  createdAt?: string;
}

// ── Payment ──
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

// ── Analytics ──
export interface AnalyticsData {
  totalRevenue: number;
  totalOrders: number;
  totalProducts: number;
  totalUsers: number;
  recentOrders: Order[];
  revenueByDay?: { date: string; revenue: number }[];
  topProducts?: { _id: string; productName: string; totalSold: number }[];
}

// ── Dashboard Stats ──
export interface DashboardStats {
  totalOrders: number;
  totalRevenue: number;
  totalCustomers: number;
  totalProducts: number;
  ordersByStatus: Record<string, number>;
  recentOrders: Order[];
}
