import { Router } from "express";
import { isAuthenticated, isAdmin, attachUser } from "../middlewares/auth.middleware";
import orderController from "../controllers/order.controller";
import { generalApiLimiter } from "../middlewares/rateLimiter";
import { validateResource } from "../middlewares/validateResource";
import { createOrderSchema, updateOrderStatusSchema } from "../../shared/src/schemas";

const router = Router();

router.post("/", generalApiLimiter, attachUser, validateResource(createOrderSchema), orderController.addOrder);
router.get("/", isAuthenticated, isAdmin, orderController.getAllOrder);
router.get("/my-orders", isAuthenticated, orderController.getMyOrders);
router.patch("/bulk-status", isAuthenticated, isAdmin, orderController.bulkUpdateStatus);
router.get("/:_id", attachUser, orderController.getOrderById);
router.put("/:_id", isAuthenticated, isAdmin, orderController.updateOrder);
router.delete("/:_id", isAuthenticated, isAdmin, orderController.deleteOrder);
router.patch("/:_id/cancel", attachUser, orderController.cancelOrder);
router.patch("/:_id/soft-delete", isAuthenticated, orderController.softDeleteOrder);
router.patch("/:_id/status", isAuthenticated, isAdmin, validateResource(updateOrderStatusSchema), orderController.updateStatus);

export default router;
