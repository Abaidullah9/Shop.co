import { Router } from "express";
import { isAuthenticated, isAdmin, attachUser } from "../middlewares/auth.middleware";
import paymentController from "../controllers/payment.controller";
import { generalApiLimiter } from "../middlewares/rateLimiter";

const router = Router();

router.post("/", isAuthenticated, isAdmin, paymentController.addPayment);
router.post("/create-checkout-session", generalApiLimiter, attachUser, paymentController.createCheckoutSession);
router.get("/session/:transactionId", attachUser, paymentController.verifyCheckoutSession);
router.post("/webhook", paymentController.webhook);
router.get("/", isAuthenticated, isAdmin, paymentController.getAllPayment);
router.get("/:_id", attachUser, paymentController.getPaymentById);
router.put("/:_id", isAuthenticated, isAdmin, paymentController.updatePayment);
router.delete("/:_id", isAuthenticated, isAdmin, paymentController.deletePayment);
router.patch("/:_id/status", isAuthenticated, isAdmin, paymentController.updateStatus);

export default router;
