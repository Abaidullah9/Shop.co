import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
export const objectIdSchema = z.string().regex(objectIdRegex, "Invalid ID format");

const isoDateString = z.string().refine(
  (val) => !Number.isNaN(Date.parse(val)),
  { message: "Invalid date format" }
);

// ────────── Common Params ──────────
export const objectIdParamSchema = z.object({
  params: z.object({
    _id: objectIdSchema,
  }),
});

// ────────── Auth ──────────
export const registerSchema = z.object({
  body: z.object({
    userName: z.string().trim().min(3, "Username must be at least 3 characters").max(50),
    userEmail: z.string().trim().email("Invalid email address"),
    userPassword: z.string().min(6, "Password must be at least 6 characters").max(128),
  }),
});
export type RegisterInput = z.infer<typeof registerSchema>["body"];

export const loginSchema = z.object({
  body: z.object({
    userEmail: z.string().trim().email("Invalid email address"),
    userPassword: z.string().min(1, "Password is required"),
    loginType: z.string().optional(),
  }),
});
export type LoginInput = z.infer<typeof loginSchema>["body"];

export const forgotPasswordSchema = z.object({
  body: z.object({
    userEmail: z.string().trim().email("Invalid email address"),
  }),
});

export const resetPasswordSchema = z.object({
  params: z.object({
    token: z.string().min(10, "Invalid reset token"),
  }),
  body: z.object({
    newPassword: z.string().min(6, "Password must be at least 6 characters").max(128),
  }),
});

// ────────── Category ──────────
export const createCategorySchema = z.object({
  body: z.object({
    categoryName: z.string().trim().min(1, "Category name is required").max(100),
    categoryImage: z.string().url("Must be a valid URL").optional(),
    categoryDescription: z.string().max(500).optional(),
  }),
});

export const updateCategorySchema = z.object({
  params: z.object({ _id: objectIdSchema }),
  body: z.object({
    categoryName: z.string().trim().min(1).max(100).optional(),
    categoryImage: z.string().url().optional(),
    categoryDescription: z.string().max(500).optional(),
  }),
});

// ────────── Brand ──────────
export const createBrandSchema = z.object({
  body: z.object({
    brandName: z.string().trim().min(1, "Brand name is required").max(100),
    brandImage: z.string().url("Must be a valid URL").optional(),
    brandDescription: z.string().max(500).optional(),
  }),
});

export const updateBrandSchema = z.object({
  params: z.object({ _id: objectIdSchema }),
  body: z.object({
    brandName: z.string().trim().min(1).max(100).optional(),
    brandImage: z.string().url().optional(),
    brandDescription: z.string().max(500).optional(),
  }),
});

// ────────── Color ──────────
export const createColorSchema = z.object({
  body: z.object({
    productColorName: z.string().trim().min(1, "Color name is required").max(60),
    hexCode: z.string().regex(/^#([0-9a-fA-F]{3}){1,2}$/, "Invalid hex code"),
  }),
});

export const updateColorSchema = z.object({
  params: z.object({ _id: objectIdSchema }),
  body: z.object({
    productColorName: z.string().trim().min(1).max(60).optional(),
    hexCode: z.string().regex(/^#([0-9a-fA-F]{3}){1,2}$/).optional(),
  }),
});

// ────────── Size ──────────
export const createSizeSchema = z.object({
  body: z.object({
    sizeName: z.string().trim().min(1, "Size name is required").max(30),
    displayOrder: z.number().int().optional(),
  }),
});

export const updateSizeSchema = z.object({
  params: z.object({ _id: objectIdSchema }),
  body: z.object({
    sizeName: z.string().trim().min(1).max(30).optional(),
    displayOrder: z.number().int().optional(),
  }),
});

// ────────── Product ──────────
export const createProductSchema = z.object({
  body: z.object({
    productName: z.string().trim().min(1, "Product name is required").max(200),
    productDescription: z.string().max(5000).optional(),
    categoryId: objectIdSchema,
    brandId: objectIdSchema,
    productImages: z.any().optional(),
  }),
});

export const updateProductSchema = z.object({
  params: z.object({ _id: objectIdSchema }),
  body: z.object({
    productName: z.string().trim().min(1).max(200).optional(),
    productDescription: z.string().max(5000).optional(),
    categoryId: objectIdSchema.optional(),
    brandId: objectIdSchema.optional(),
    existingImages: z.any().optional(),
    productImages: z.any().optional(),
    isActive: z.union([z.boolean(), z.enum(["true", "false"])]).optional(),
  }),
});

// ────────── Product Variant ──────────
export const createVariantSchema = z.object({
  body: z.object({
    productId: objectIdSchema,
    colorId: objectIdSchema,
    sizeId: objectIdSchema,
    stockQuantity: z.number().int().nonnegative("Stock quantity must be non-negative"),
    variantPrice: z.number().nonnegative("Price must be non-negative"),
    sku: z.string().max(100).optional(),
  }),
});

export const updateVariantSchema = z.object({
  params: z.object({ _id: objectIdSchema }),
  body: z.object({
    productId: objectIdSchema.optional(),
    colorId: objectIdSchema.optional(),
    sizeId: objectIdSchema.optional(),
    stockQuantity: z.number().int().nonnegative().optional(),
    variantPrice: z.number().nonnegative().optional(),
    sku: z.string().max(100).optional(),
  }),
});

// ────────── Cart ──────────
export const addToCartSchema = z.object({
  body: z
    .object({
      products: z
        .array(
          z.object({
            productId: objectIdSchema,
            productVariantStockId: objectIdSchema,
            quantityOrderedByUser: z.number().int().positive("Quantity must be at least 1"),
          })
        )
        .min(1, "Cart must contain at least one product")
        .optional(),
      variantId: objectIdSchema.optional(),
      quantity: z.number().int().positive("Quantity must be at least 1").optional(),
    })
    .refine((data) => data.products || (data.variantId && data.quantity !== undefined), {
      message: "Must provide either products array or variantId and quantity",
    }),
});

export const updateCartItemSchema = z.object({
  body: z.object({
    variantId: objectIdSchema,
    quantity: z.number().int().min(0, "Quantity must be non-negative"),
  }),
});

// ────────── Order ──────────
export const createOrderSchema = z.object({
  body: z.object({
    paymentMethod: z.enum(["Stripe", "COD", "Cash on Delivery"]),
    shippingAddress: z.object({
      userName: z.string().trim().min(1, "Username is required"),
      phone: z.string().trim().min(1, "Phone number is required"),
      street: z.string().trim().min(1, "Street is required"),
      city: z.string().trim().min(1, "City is required"),
      state: z.string().optional().or(z.literal("")),
      country: z.string().trim().min(1, "Country is required"),
      zipcode: z.string().optional().or(z.literal("")),
      email: z.string().email("Invalid email format").optional().or(z.literal("")),
    }),
    couponCode: z.string().trim().optional(),
    idempotencyKey: z.string().trim().max(128).optional(),
  }),
});
export type CreateOrderInput = z.infer<typeof createOrderSchema>["body"];

const orderStatusValues = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
] as const;

const paymentStatusValues = ["pending", "paid", "failed", "refunded"] as const;

export const updateOrderStatusSchema = z.object({
  params: z.object({ _id: objectIdSchema }),
  body: z.object({
    orderStatus: z.enum(orderStatusValues),
  }),
});

export const updateOrderPaymentStatusSchema = z.object({
  params: z.object({ _id: objectIdSchema }),
  body: z.object({
    paymentStatus: z.enum(paymentStatusValues),
  }),
});

export const updateOrderSchema = z.object({
  params: z.object({ _id: objectIdSchema }),
  body: z.object({
    orderStatus: z.enum(orderStatusValues).optional(),
    paymentStatus: z.enum(paymentStatusValues).optional(),
    adminNote: z.string().max(2000).optional(),
  }),
});

export const bulkOrderStatusSchema = z.object({
  body: z
    .object({
      orderIds: z.array(objectIdSchema).min(1, "At least one orderId is required").max(100),
      orderStatus: z.enum(orderStatusValues).optional(),
      toStatus: z.enum(orderStatusValues).optional(),
    })
    .refine((data) => Boolean(data.orderStatus || data.toStatus), {
      message: "Either orderStatus or toStatus is required",
    }),
});

// ────────── Coupon ──────────
export const createCouponSchema = z.object({
  body: z.object({
    couponCode: z.string().trim().min(3, "Coupon code must be at least 3 characters").max(50),
    couponType: z.enum(["percentage", "fixed"]),
    discount: z.number().positive("Discount value must be positive"),
    minAmount: z.number().nonnegative().optional(),
    usageLimit: z.number().int().positive().optional(),
    startDate: isoDateString.optional(),
    expiryDate: isoDateString.optional(),
    isActive: z.boolean().optional(),
  }),
});

export const updateCouponSchema = z.object({
  params: z.object({ _id: objectIdSchema }),
  body: z.object({
    couponCode: z.string().trim().min(3).max(50).optional(),
    couponType: z.enum(["percentage", "fixed"]).optional(),
    discount: z.number().positive().optional(),
    minAmount: z.number().nonnegative().optional(),
    usageLimit: z.number().int().positive().optional(),
    startDate: isoDateString.optional(),
    expiryDate: isoDateString.optional(),
    isActive: z.boolean().optional(),
  }),
});

export const validateCouponSchema = z.object({
  body: z.object({
    couponCode: z.string().trim().min(1, "Coupon code is required").max(50),
    cartSubtotal: z.number().nonnegative().optional(),
    subtotal: z.number().nonnegative().optional(),
    orderAmount: z.number().nonnegative().optional(),
  }),
});

// ────────── Review ──────────
export const createReviewSchema = z.object({
  body: z.object({
    productId: objectIdSchema,
    rating: z.number().min(1).max(5, "Rating must be between 1 and 5"),
    reviewDetail: z.string().max(2000).optional(),
  }),
});

export const updateReviewSchema = z.object({
  params: z.object({ _id: objectIdSchema }),
  body: z.object({
    rating: z.number().min(1).max(5).optional(),
    reviewDetail: z.string().max(2000).optional(),
  }),
});

// ────────── User ──────────
export const updateUserSchema = z.object({
  body: z.object({
    userName: z.string().trim().min(3).max(50).optional(),
    userEmail: z.string().trim().email().optional(),
    phoneNumber: z.string().max(30).optional(),
    userPassword: z.string().min(6, "Password must be at least 6 characters").max(128).optional(),
    currentPassword: z.string().min(1).optional(),
  }),
});

export const adminUpdateUserSchema = z.object({
  params: z.object({ _id: objectIdSchema }),
  body: z.object({
    userName: z.string().trim().min(3).max(50).optional(),
    userPassword: z.string().min(6, "Password must be at least 6 characters").max(128).optional(),
  }),
});

export const updateUserRoleSchema = z.object({
  params: z.object({ _id: objectIdSchema }),
  body: z.object({
    userRole: objectIdSchema,
  }),
});

export const updateStatusSchema = z.object({
  params: z.object({ _id: objectIdSchema }),
  body: z
    .object({
      isActive: z.boolean().optional(),
      status: z.boolean().optional(),
    })
    .refine((data) => data.isActive !== undefined || data.status !== undefined, {
      message: "Must provide isActive or status",
    }),
});

// ────────── Role & Action ──────────
export const createRoleSchema = z.object({
  body: z.object({
    roleName: z.string().trim().min(1, "Role name is required").max(50),
    roleDescription: z.string().max(300).optional(),
    roleAction: z.array(objectIdSchema).optional(),
  }),
});

export const updateRoleSchema = z.object({
  params: z.object({ _id: objectIdSchema }),
  body: z.object({
    roleName: z.string().trim().min(1).max(50).optional(),
    roleDescription: z.string().max(300).optional(),
    roleAction: z.array(objectIdSchema).optional(),
  }),
});

export const createActionSchema = z.object({
  body: z.object({
    actionName: z.string().trim().min(1, "Action name is required").max(80),
    actionDescription: z.string().max(300).optional(),
  }),
});

export const updateActionSchema = z.object({
  params: z.object({ _id: objectIdSchema }),
  body: z.object({
    actionName: z.string().trim().min(1).max(80).optional(),
    actionDescription: z.string().max(300).optional(),
  }),
});

// ────────── Sale ──────────
export const createSaleSchema = z.object({
  body: z.object({
    saleName: z.string().trim().min(1, "Sale name is required").max(150),
    saleDescription: z.string().max(500).optional(),
    discountType: z.enum(["percentage", "fixed"]),
    discountValue: z.number().positive("Discount value must be positive"),
    applyOn: z.enum(["product", "category", "brand", "everything"]),
    startDate: isoDateString,
    endDate: isoDateString,
    productIds: z.array(objectIdSchema).optional(),
    categoryIds: z.array(objectIdSchema).optional(),
    brandIds: z.array(objectIdSchema).optional(),
    isActive: z.boolean().optional(),
  }),
});

export const updateSaleSchema = z.object({
  params: z.object({ _id: objectIdSchema }),
  body: z.object({
    saleName: z.string().trim().min(1).max(150).optional(),
    saleDescription: z.string().max(500).optional(),
    discountType: z.enum(["percentage", "fixed"]).optional(),
    discountValue: z.number().positive().optional(),
    applyOn: z.enum(["product", "category", "brand", "everything"]).optional(),
    startDate: isoDateString.optional(),
    endDate: isoDateString.optional(),
    productIds: z.array(objectIdSchema).optional(),
    categoryIds: z.array(objectIdSchema).optional(),
    brandIds: z.array(objectIdSchema).optional(),
    isActive: z.boolean().optional(),
  }),
});

// ────────── Shipping Address ──────────
export const createShippingAddressSchema = z.object({
  body: z.object({
    street: z.string().trim().min(1, "Street is required").max(200),
    city: z.string().trim().min(1, "City is required").max(100),
    state: z.string().trim().min(1, "State is required").max(100),
    zipcode: z.string().trim().min(1, "Zipcode is required").max(20),
    country: z.string().trim().min(1, "Country is required").max(100),
    phone: z.string().trim().max(30).optional(),
    isDefault: z.boolean().optional(),
  }),
});

export const updateShippingAddressSchema = z.object({
  params: z.object({ _id: objectIdSchema }),
  body: z.object({
    street: z.string().trim().min(1).max(200).optional(),
    city: z.string().trim().min(1).max(100).optional(),
    state: z.string().trim().min(1).max(100).optional(),
    zipcode: z.string().trim().min(1).max(20).optional(),
    country: z.string().trim().min(1).max(100).optional(),
    phone: z.string().trim().max(30).optional(),
    isDefault: z.boolean().optional(),
  }),
});

// ────────── Payment ──────────
export const createCheckoutSessionSchema = z.object({
  body: z.object({
    orderId: objectIdSchema,
  }),
});

export const updatePaymentStatusSchema = z.object({
  params: z.object({ _id: objectIdSchema }),
  body: z.object({
    status: z.enum(["pending", "success", "failed", "refunded"]),
  }),
});
