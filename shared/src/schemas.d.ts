import { z } from "zod";
export declare const registerSchema: z.ZodObject<{
    body: z.ZodObject<{
        userName: z.ZodString;
        userEmail: z.ZodString;
        userPassword: z.ZodString;
    }, z.core.$strip>;
}, z.core.$strip>;
export type RegisterInput = z.infer<typeof registerSchema>["body"];
export declare const loginSchema: z.ZodObject<{
    body: z.ZodObject<{
        userEmail: z.ZodString;
        userPassword: z.ZodString;
        loginType: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
export type LoginInput = z.infer<typeof loginSchema>["body"];
export declare const createCategorySchema: z.ZodObject<{
    body: z.ZodObject<{
        categoryName: z.ZodString;
        categoryImage: z.ZodOptional<z.ZodString>;
        categoryDescription: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const updateCategorySchema: z.ZodObject<{
    body: z.ZodObject<{
        categoryName: z.ZodOptional<z.ZodString>;
        categoryImage: z.ZodOptional<z.ZodString>;
        categoryDescription: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const createBrandSchema: z.ZodObject<{
    body: z.ZodObject<{
        brandName: z.ZodString;
        brandImage: z.ZodOptional<z.ZodString>;
        brandDescription: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const updateBrandSchema: z.ZodObject<{
    body: z.ZodObject<{
        brandName: z.ZodOptional<z.ZodString>;
        brandImage: z.ZodOptional<z.ZodString>;
        brandDescription: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const createColorSchema: z.ZodObject<{
    body: z.ZodObject<{
        productColorName: z.ZodString;
        hexCode: z.ZodString;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const updateColorSchema: z.ZodObject<{
    body: z.ZodObject<{
        productColorName: z.ZodOptional<z.ZodString>;
        hexCode: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const createSizeSchema: z.ZodObject<{
    body: z.ZodObject<{
        sizeName: z.ZodString;
        displayOrder: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const updateSizeSchema: z.ZodObject<{
    body: z.ZodObject<{
        sizeName: z.ZodOptional<z.ZodString>;
        displayOrder: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const createProductSchema: z.ZodObject<{
    body: z.ZodObject<{
        productName: z.ZodString;
        productDescription: z.ZodOptional<z.ZodString>;
        categoryId: z.ZodString;
        brandId: z.ZodString;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const updateProductSchema: z.ZodObject<{
    body: z.ZodObject<{
        productName: z.ZodOptional<z.ZodString>;
        productDescription: z.ZodOptional<z.ZodString>;
        categoryId: z.ZodOptional<z.ZodString>;
        brandId: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const createVariantSchema: z.ZodObject<{
    body: z.ZodObject<{
        productId: z.ZodString;
        colorId: z.ZodString;
        sizeId: z.ZodString;
        stockQuantity: z.ZodNumber;
        variantPrice: z.ZodNumber;
        sku: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const updateVariantSchema: z.ZodObject<{
    body: z.ZodObject<{
        productId: z.ZodOptional<z.ZodString>;
        colorId: z.ZodOptional<z.ZodString>;
        sizeId: z.ZodOptional<z.ZodString>;
        stockQuantity: z.ZodOptional<z.ZodNumber>;
        variantPrice: z.ZodOptional<z.ZodNumber>;
        sku: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const addToCartSchema: z.ZodObject<{
    body: z.ZodObject<{
        products: z.ZodOptional<z.ZodArray<z.ZodObject<{
            productId: z.ZodString;
            productVariantStockId: z.ZodString;
            quantityOrderedByUser: z.ZodNumber;
        }, z.core.$strip>>>;
        variantId: z.ZodOptional<z.ZodString>;
        quantity: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const createOrderSchema: z.ZodObject<{
    body: z.ZodObject<{
        paymentMethod: z.ZodEnum<{
            COD: "COD";
            "Cash on Delivery": "Cash on Delivery";
            Stripe: "Stripe";
        }>;
        shippingAddress: z.ZodOptional<z.ZodObject<{
            userName: z.ZodString;
            phone: z.ZodString;
            street: z.ZodString;
            city: z.ZodString;
            state: z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>;
            country: z.ZodString;
            zipcode: z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>;
            email: z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>;
        }, z.core.$strip>>;
        couponCode: z.ZodOptional<z.ZodString>;
        idempotencyKey: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>["body"];
export declare const updateOrderStatusSchema: z.ZodObject<{
    body: z.ZodObject<{
        orderStatus: z.ZodEnum<{
            cancelled: "cancelled";
            delivered: "delivered";
            pending: "pending";
            processing: "processing";
            shipped: "shipped";
        }>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const createCouponSchema: z.ZodObject<{
    body: z.ZodObject<{
        couponCode: z.ZodString;
        couponType: z.ZodEnum<{
            fixed: "fixed";
            percentage: "percentage";
        }>;
        discount: z.ZodNumber;
        minAmount: z.ZodOptional<z.ZodNumber>;
        startDate: z.ZodOptional<z.ZodString>;
        expiryDate: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const updateCouponSchema: z.ZodObject<{
    body: z.ZodObject<{
        couponCode: z.ZodOptional<z.ZodString>;
        couponType: z.ZodOptional<z.ZodEnum<{
            fixed: "fixed";
            percentage: "percentage";
        }>>;
        discount: z.ZodOptional<z.ZodNumber>;
        minAmount: z.ZodOptional<z.ZodNumber>;
        startDate: z.ZodOptional<z.ZodString>;
        expiryDate: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const createReviewSchema: z.ZodObject<{
    body: z.ZodObject<{
        productId: z.ZodString;
        rating: z.ZodNumber;
        reviewDetail: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const updateReviewSchema: z.ZodObject<{
    body: z.ZodObject<{
        rating: z.ZodOptional<z.ZodNumber>;
        reviewDetail: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const updateUserSchema: z.ZodObject<{
    body: z.ZodObject<{
        userName: z.ZodOptional<z.ZodString>;
        userEmail: z.ZodOptional<z.ZodString>;
        phoneNumber: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const updateStatusSchema: z.ZodObject<{
    body: z.ZodObject<{
        isActive: z.ZodOptional<z.ZodBoolean>;
        status: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const createRoleSchema: z.ZodObject<{
    body: z.ZodObject<{
        roleName: z.ZodString;
        roleDescription: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const updateRoleSchema: z.ZodObject<{
    body: z.ZodObject<{
        roleName: z.ZodOptional<z.ZodString>;
        roleDescription: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const createSaleSchema: z.ZodObject<{
    body: z.ZodObject<{
        saleName: z.ZodString;
        discountType: z.ZodEnum<{
            fixed: "fixed";
            percentage: "percentage";
        }>;
        discountValue: z.ZodNumber;
        applyOn: z.ZodEnum<{
            brand: "brand";
            category: "category";
            everything: "everything";
            product: "product";
        }>;
        startDate: z.ZodString;
        endDate: z.ZodString;
        productIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
        categoryIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
        brandIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const updateSaleSchema: z.ZodObject<{
    body: z.ZodObject<{
        saleName: z.ZodOptional<z.ZodString>;
        discountType: z.ZodOptional<z.ZodEnum<{
            fixed: "fixed";
            percentage: "percentage";
        }>>;
        discountValue: z.ZodOptional<z.ZodNumber>;
        applyOn: z.ZodOptional<z.ZodEnum<{
            brand: "brand";
            category: "category";
            everything: "everything";
            product: "product";
        }>>;
        startDate: z.ZodOptional<z.ZodString>;
        endDate: z.ZodOptional<z.ZodString>;
        productIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
        categoryIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
        brandIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const createShippingAddressSchema: z.ZodObject<{
    body: z.ZodObject<{
        street: z.ZodString;
        city: z.ZodString;
        state: z.ZodString;
        zipcode: z.ZodString;
        country: z.ZodString;
        phone: z.ZodOptional<z.ZodString>;
        isDefault: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const updateShippingAddressSchema: z.ZodObject<{
    body: z.ZodObject<{
        street: z.ZodOptional<z.ZodString>;
        city: z.ZodOptional<z.ZodString>;
        state: z.ZodOptional<z.ZodString>;
        zipcode: z.ZodOptional<z.ZodString>;
        country: z.ZodOptional<z.ZodString>;
        phone: z.ZodOptional<z.ZodString>;
        isDefault: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strip>;
}, z.core.$strip>;
//# sourceMappingURL=schemas.d.ts.map