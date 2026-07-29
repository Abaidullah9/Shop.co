"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const coupon_controller_1 = __importDefault(require("../controllers/coupon.controller"));
const validateResource_1 = require("../middlewares/validateResource");
const schemas_1 = require("../../shared/src/schemas");
const router = (0, express_1.Router)();
router.post("/", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.createCouponSchema), coupon_controller_1.default.addCoupon);
router.post("/validate", auth_middleware_1.attachUser, coupon_controller_1.default.validateCoupon);
router.get("/", auth_middleware_1.attachUser, coupon_controller_1.default.getAllCoupon);
router.get("/:_id", auth_middleware_1.attachUser, coupon_controller_1.default.getCouponById);
router.put("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.updateCouponSchema), coupon_controller_1.default.updateCoupon);
router.delete("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, coupon_controller_1.default.deleteCoupon);
router.patch("/:_id/status", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.updateStatusSchema), coupon_controller_1.default.updateStatus);
exports.default = router;
//# sourceMappingURL=coupon.routes.js.map