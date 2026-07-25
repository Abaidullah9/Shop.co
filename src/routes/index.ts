import userRoutes from "./user.routes";
import sizeRoutes from "./size.routes";
import shippingAddressRoutes from "./shippingAddress.routes";
import saleRoutes from "./sale.routes";
import roleRoutes from "./role.routes";
import reviewRoutes from "./review.routes";
import productVariantRoutes from "./productVariant.routes";
import productRoutes from "./product.routes";
import paymentRoutes from "./payment.routes";
import orderRoutes from "./order.routes";
import couponRoutes from "./coupon.routes";
import colorRoutes from "./color.routes";
import categoryRoutes from "./category.routes";
import cartRoutes from "./cart.routes";
import brandRoutes from "./brand.routes";
import actionRoutes from "./action.routes";
import analyticsRoutes from "./analytics.routes";
import { Router } from "express";
import { generalApiLimiter } from "../middlewares/rateLimiter";

const router = Router();

if (process.env.NODE_ENV === "production") {
    router.use(generalApiLimiter);
}

router.use("/analytics", analyticsRoutes);
router.use("/actions", actionRoutes);
router.use("/brands", brandRoutes);
router.use("/carts", cartRoutes);
router.use("/categories", categoryRoutes);
router.use("/colors", colorRoutes);
router.use("/coupons", couponRoutes);
router.use("/orders", orderRoutes);
router.use("/payments", paymentRoutes);
router.use("/products", productRoutes);
router.use("/productVariants", productVariantRoutes);
router.use("/reviews", reviewRoutes);
router.use("/roles", roleRoutes);
router.use("/sales", saleRoutes);
router.use("/shipping-addresses", shippingAddressRoutes);
router.use("/sizes", sizeRoutes);
router.use("/users", userRoutes);

export default router;
