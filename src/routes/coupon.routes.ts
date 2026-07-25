import { Router } from "express";
import { isAuthenticated, isAdmin, attachUser } from "../middlewares/auth.middleware";
import couponController from "../controllers/coupon.controller";
import { generalApiLimiter } from "../middlewares/rateLimiter";
import { validateResource } from "../middlewares/validateResource";
import { createCouponSchema, updateCouponSchema, updateStatusSchema } from "../utils/validations/schemas";

const router = Router();

router.post("/", isAuthenticated, isAdmin, validateResource(createCouponSchema), couponController.addCoupon);
router.post("/validate", generalApiLimiter, attachUser, couponController.validateCoupon);
router.get("/", attachUser, couponController.getAllCoupon);
router.get("/:_id", attachUser, couponController.getCouponById);
router.put("/:_id", isAuthenticated, isAdmin, validateResource(updateCouponSchema), couponController.updateCoupon);
router.delete("/:_id", isAuthenticated, isAdmin, couponController.deleteCoupon);
router.patch("/:_id/status", isAuthenticated, isAdmin, validateResource(updateStatusSchema), couponController.updateStatus);

export default router;
