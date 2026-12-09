import { Router } from "express";
import { isAuthenticated, isAdmin, attachUser } from "../middlewares/auth.middleware";
import couponController from "../controllers/coupon.controller";
import { validateResource } from "../middlewares/validateResource";
import {
    createCouponSchema,
    updateCouponSchema,
    updateStatusSchema,
    validateCouponSchema,
    objectIdParamSchema,
} from "../../shared/src/schemas";

const router = Router();

router.post("/", isAuthenticated, isAdmin, validateResource(createCouponSchema), couponController.addCoupon);
router.post("/validate", attachUser, validateResource(validateCouponSchema), couponController.validateCoupon);
router.get("/", attachUser, couponController.getAllCoupon);
router.get("/:_id", attachUser, validateResource(objectIdParamSchema), couponController.getCouponById);
router.put("/:_id", isAuthenticated, isAdmin, validateResource(updateCouponSchema), couponController.updateCoupon);
router.delete("/:_id", isAuthenticated, isAdmin, validateResource(objectIdParamSchema), couponController.deleteCoupon);
router.patch("/:_id/status", isAuthenticated, isAdmin, validateResource(updateStatusSchema), couponController.updateStatus);

export default router;
