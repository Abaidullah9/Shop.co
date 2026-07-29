import { z } from "zod";
// ────────── Auth ──────────
export const registerSchema = z.object({
    body: z.object({
        userName: z.string().min(3, "Username must be at least 3 characters").max(50),
        userEmail: z.string().email("Invalid email address"),
        userPassword: z.string().min(6, "Password must be at least 6 characters"),
    }),
});
export const loginSchema = z.object({
    body: z.object({
        userEmail: z.string().email("Invalid email address"),
        userPassword: z.string().min(1, "Password is required"),
        loginType: z.string().optional(),
    }),
});
// ────────── Category ──────────
export const createCategorySchema = z.object({
    body: z.object({
        categoryName: z.string().min(1, "Category name is required"),
        categoryImage: z.string().url("Must be a valid URL").optional(),
        categoryDescription: z.string().optional(),
    }),
});
export const updateCategorySchema = z.object({
    body: z.object({
        categoryName: z.string().min(1).optional(),
        categoryImage: z.string().url().optional(),
        categoryDescription: z.string().optional(),
    }),
});
// ────────── Brand ──────────
export const createBrandSchema = z.object({
    body: z.object({
        brandName: z.string().min(1, "Brand name is required"),
        brandImage: z.string().url("Must be a valid URL").optional(),
        brandDescription: z.string().optional(),
    }),
});
export const updateBrandSchema = z.object({
    body: z.object({
        brandName: z.string().min(1).optional(),
        brandImage: z.string().url().optional(),
        brandDescription: z.string().optional(),
    }),
});
// ────────── Color ──────────
export const createColorSchema = z.object({
    body: z.object({
        productColorName: z.string().min(1, "Color name is required"),
        hexCode: z.string().regex(/^#([0-9a-fA-F]{3}){1,2}$/, "Invalid hex code"),
    }),
});
export const updateColorSchema = z.object({
    body: z.object({
        productColorName: z.string().min(1).optional(),
        hexCode: z.string().regex(/^#([0-9a-fA-F]{3}){1,2}$/).optional(),
    }),
});
// ────────── Size ──────────
export const createSizeSchema = z.object({
    body: z.object({
        sizeName: z.string().min(1, "Size name is required"),
        displayOrder: z.number().optional(),
    }),
});
export const updateSizeSchema = z.object({
    body: z.object({
        sizeName: z.string().min(1).optional(),
        displayOrder: z.number().optional(),
    }),
});
// ────────── Product ──────────
export const createProductSchema = z.object({
    body: z.object({
        productName: z.string().min(1, "Product name is required"),
        productDescription: z.string().optional(),
        categoryId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid Category ID"),
        brandId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid Brand ID"),
    }),
});
export const updateProductSchema = z.object({
    body: z.object({
        productName: z.string().min(1).optional(),
        productDescription: z.string().optional(),
        categoryId: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
        brandId: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
    }),
});
// ────────── Product Variant ──────────
export const createVariantSchema = z.object({
    body: z.object({
        productId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid Product ID"),
        colorId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid Color ID"),
        sizeId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid Size ID"),
        stockQuantity: z.number().int().nonnegative("Stock quantity must be non-negative"),
        variantPrice: z.number().nonnegative("Price must be non-negative"),
        sku: z.string().optional(),
    }),
});
export const updateVariantSchema = z.object({
    body: z.object({
        productId: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
        colorId: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
        sizeId: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
        stockQuantity: z.number().int().nonnegative().optional(),
        variantPrice: z.number().nonnegative().optional(),
        sku: z.string().optional(),
    }),
});
// ────────── Cart ──────────
export const addToCartSchema = z.object({
    body: z
        .object({
        products: z
            .array(z.object({
            productId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid Product ID"),
            productVariantStockId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid Variant ID"),
            quantityOrderedByUser: z.number().int().positive("Quantity must be at least 1"),
        }))
            .min(1, "Cart must contain at least one product")
            .optional(),
        variantId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid Variant ID").optional(),
        quantity: z.number().int().min(0, "Quantity must be at least 0").optional(),
    })
        .refine((data) => data.products || (data.variantId && data.quantity !== undefined), {
        message: "Must provide either products array or variantId and quantity",
    }),
});
// ────────── Order ──────────
export const createOrderSchema = z.object({
    body: z.object({
        paymentMethod: z.enum(["Stripe", "COD", "Cash on Delivery"]),
        shippingAddress: z
            .object({
            userName: z.string().min(1, "Username is required"),
            phone: z.string().min(1, "Phone number is required"),
            street: z.string().min(1, "Street is required"),
            city: z.string().min(1, "City is required"),
            state: z.string().optional().or(z.literal('')),
            country: z.string().min(1, "Country is required"),
            zipcode: z.string().optional().or(z.literal('')),
            email: z.string().email("Invalid email format").optional().or(z.literal('')),
        })
            .optional(),
        couponCode: z.string().optional(),
        idempotencyKey: z.string().optional(),
    }),
});
export const updateOrderStatusSchema = z.object({
    body: z.object({
        orderStatus: z.enum(["pending", "processing", "shipped", "delivered", "cancelled"]),
    }),
});
// ────────── Coupon ──────────
export const createCouponSchema = z.object({
    body: z.object({
        couponCode: z.string().min(3, "Coupon code must be at least 3 characters"),
        couponType: z.enum(["percentage", "fixed"]),
        discount: z.number().positive("Discount value must be positive"),
        minAmount: z.number().nonnegative().optional(),
        startDate: z.string().datetime().optional(),
        expiryDate: z.string().datetime().optional(),
    }),
});
export const updateCouponSchema = z.object({
    body: z.object({
        couponCode: z.string().min(3).optional(),
        couponType: z.enum(["percentage", "fixed"]).optional(),
        discount: z.number().positive().optional(),
        minAmount: z.number().nonnegative().optional(),
        startDate: z.string().datetime().optional(),
        expiryDate: z.string().datetime().optional(),
    }),
});
// ────────── Review ──────────
export const createReviewSchema = z.object({
    body: z.object({
        productId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid Product ID"),
        rating: z.number().min(1).max(5, "Rating must be between 1 and 5"),
        reviewDetail: z.string().optional(),
    }),
});
export const updateReviewSchema = z.object({
    body: z.object({
        rating: z.number().min(1).max(5).optional(),
        reviewDetail: z.string().optional(),
    }),
});
// ────────── User ──────────
export const updateUserSchema = z.object({
    body: z.object({
        userName: z.string().min(3).max(50).optional(),
        userEmail: z.string().email().optional(),
        phoneNumber: z.string().optional(),
    }),
});
export const updateStatusSchema = z.object({
    body: z
        .object({
        isActive: z.boolean().optional(),
        status: z.boolean().optional(),
    })
        .refine((data) => data.isActive !== undefined || data.status !== undefined, {
        message: "Must provide isActive or status",
    }),
});
// ────────── Role ──────────
export const createRoleSchema = z.object({
    body: z.object({
        roleName: z.string().min(1, "Role name is required"),
        roleDescription: z.string().optional(),
    }),
});
export const updateRoleSchema = z.object({
    body: z.object({
        roleName: z.string().min(1).optional(),
        roleDescription: z.string().optional(),
    }),
});
// ────────── Sale ──────────
export const createSaleSchema = z.object({
    body: z.object({
        saleName: z.string().min(1, "Sale name is required"),
        discountType: z.enum(["percentage", "fixed"]),
        discountValue: z.number().min(0),
        applyOn: z.enum(["product", "category", "brand", "everything"]),
        startDate: z.string().datetime(),
        endDate: z.string().datetime(),
        productIds: z.array(z.string().regex(/^[0-9a-fA-F]{24}$/)).optional(),
        categoryIds: z.array(z.string().regex(/^[0-9a-fA-F]{24}$/)).optional(),
        brandIds: z.array(z.string().regex(/^[0-9a-fA-F]{24}$/)).optional(),
    }),
});
export const updateSaleSchema = z.object({
    body: z.object({
        saleName: z.string().min(1).optional(),
        discountType: z.enum(["percentage", "fixed"]).optional(),
        discountValue: z.number().min(0).optional(),
        applyOn: z.enum(["product", "category", "brand", "everything"]).optional(),
        startDate: z.string().datetime().optional(),
        endDate: z.string().datetime().optional(),
        productIds: z.array(z.string().regex(/^[0-9a-fA-F]{24}$/)).optional(),
        categoryIds: z.array(z.string().regex(/^[0-9a-fA-F]{24}$/)).optional(),
        brandIds: z.array(z.string().regex(/^[0-9a-fA-F]{24}$/)).optional(),
    }),
});
// ────────── Shipping Address ──────────
export const createShippingAddressSchema = z.object({
    body: z.object({
        street: z.string().min(1, "Street is required"),
        city: z.string().min(1, "City is required"),
        state: z.string().min(1, "State is required"),
        zipcode: z.string().min(1, "Zipcode is required"),
        country: z.string().min(1, "Country is required"),
        phone: z.string().optional(),
        isDefault: z.boolean().optional(),
    }),
});
export const updateShippingAddressSchema = z.object({
    body: z.object({
        street: z.string().min(1).optional(),
        city: z.string().min(1).optional(),
        state: z.string().min(1).optional(),
        zipcode: z.string().min(1).optional(),
        country: z.string().min(1).optional(),
        phone: z.string().optional(),
        isDefault: z.boolean().optional(),
    }),
});
//# sourceMappingURL=schemas.js.map