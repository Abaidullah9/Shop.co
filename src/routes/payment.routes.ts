import { Router } from "express";
import { isAuthenticated, isAdmin, attachUser } from "../middlewares/auth.middleware";
import paymentController from "../controllers/payment.controller";
import { validateResource } from "../middlewares/validateResource";
import {
    createCheckoutSessionSchema,
    updatePaymentStatusSchema,
    objectIdParamSchema,
} from "../../shared/src/schemas";

const router = Router();

router.post("/", isAuthenticated, isAdmin, paymentController.addPayment);
router.post("/create-checkout-session", attachUser, validateResource(createCheckoutSessionSchema), paymentController.createCheckoutSession);
router.get("/session/:transactionId", attachUser, paymentController.verifyCheckoutSession);
router.post("/webhook", paymentController.webhook);
router.get("/", isAuthenticated, isAdmin, paymentController.getAllPayment);
router.get("/:_id", attachUser, validateResource(objectIdParamSchema), paymentController.getPaymentById);
router.put("/:_id", isAuthenticated, isAdmin, validateResource(objectIdParamSchema), paymentController.updatePayment);
router.delete("/:_id", isAuthenticated, isAdmin, validateResource(objectIdParamSchema), paymentController.deletePayment);
router.patch("/:_id/status", isAuthenticated, isAdmin, validateResource(updatePaymentStatusSchema), paymentController.updateStatus);

export default router;
