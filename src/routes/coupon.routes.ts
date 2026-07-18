import { Router } from "express";
import { isAuthenticated, isAdmin, attachUser } from "../middlewares/auth.middleware";
import couponController from "../controllers/coupon.controller";
import { generalApiLimiter } from "../middlewares/rateLimiter";

const router = Router();

router.post("/", isAuthenticated, isAdmin, couponController.addCoupon);
router.post("/validate", generalApiLimiter, attachUser, couponController.validateCoupon);
router.get("/", attachUser, couponController.getAllCoupon);
router.get("/:_id", attachUser, couponController.getCouponById);
router.put("/:_id", isAuthenticated, isAdmin, couponController.updateCoupon);
router.delete("/:_id", isAuthenticated, isAdmin, couponController.deleteCoupon);
router.patch("/:_id/status", isAuthenticated, isAdmin, couponController.updateStatus);

export default router;
