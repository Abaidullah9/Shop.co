import { Router } from "express";
import { isAuthenticated, isAdmin, attachUser } from "../middlewares/auth.middleware";
import orderController from "../controllers/order.controller";
import { validateResource } from "../middlewares/validateResource";
import {
    createOrderSchema,
    updateOrderStatusSchema,
    updateOrderPaymentStatusSchema,
    updateOrderSchema,
    bulkOrderStatusSchema,
    objectIdParamSchema,
} from "../../shared/src/schemas";

const router = Router();

router.post("/", attachUser, validateResource(createOrderSchema), orderController.addOrder);
router.get("/", isAuthenticated, isAdmin, orderController.getAllOrder);
router.get("/my-orders", isAuthenticated, orderController.getMyOrders);
router.patch("/bulk-status", isAuthenticated, isAdmin, validateResource(bulkOrderStatusSchema), orderController.bulkUpdateStatus);
router.get("/:_id", attachUser, validateResource(objectIdParamSchema), orderController.getOrderById);
router.put("/:_id", isAuthenticated, isAdmin, validateResource(updateOrderSchema), orderController.updateOrder);
router.delete("/:_id", isAuthenticated, isAdmin, validateResource(objectIdParamSchema), orderController.deleteOrder);
router.patch("/:_id/cancel", attachUser, validateResource(objectIdParamSchema), orderController.cancelOrder);
router.patch("/:_id/soft-delete", isAuthenticated, validateResource(objectIdParamSchema), orderController.softDeleteOrder);
router.patch("/:_id/status", isAuthenticated, isAdmin, validateResource(updateOrderStatusSchema), orderController.updateStatus);
router.patch("/:_id/payment-status", isAuthenticated, isAdmin, validateResource(updateOrderPaymentStatusSchema), orderController.updatePaymentStatus);

export default router;
