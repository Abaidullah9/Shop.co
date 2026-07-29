"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const payment_controller_1 = __importDefault(require("../controllers/payment.controller"));
const router = (0, express_1.Router)();
router.post("/", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, payment_controller_1.default.addPayment);
router.post("/create-checkout-session", auth_middleware_1.attachUser, payment_controller_1.default.createCheckoutSession);
router.get("/session/:transactionId", auth_middleware_1.attachUser, payment_controller_1.default.verifyCheckoutSession);
router.post("/webhook", payment_controller_1.default.webhook);
router.get("/", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, payment_controller_1.default.getAllPayment);
router.get("/:_id", auth_middleware_1.attachUser, payment_controller_1.default.getPaymentById);
router.put("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, payment_controller_1.default.updatePayment);
router.delete("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, payment_controller_1.default.deletePayment);
router.patch("/:_id/status", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, payment_controller_1.default.updateStatus);
exports.default = router;
//# sourceMappingURL=payment.routes.js.map