"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const order_controller_1 = __importDefault(require("../controllers/order.controller"));
const validateResource_1 = require("../middlewares/validateResource");
const schemas_1 = require("../../shared/src/schemas");
const router = (0, express_1.Router)();
router.post("/", auth_middleware_1.attachUser, (0, validateResource_1.validateResource)(schemas_1.createOrderSchema), order_controller_1.default.addOrder);
router.get("/", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, order_controller_1.default.getAllOrder);
router.get("/my-orders", auth_middleware_1.isAuthenticated, order_controller_1.default.getMyOrders);
router.patch("/bulk-status", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, order_controller_1.default.bulkUpdateStatus);
router.get("/:_id", auth_middleware_1.attachUser, order_controller_1.default.getOrderById);
router.put("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, order_controller_1.default.updateOrder);
router.delete("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, order_controller_1.default.deleteOrder);
router.patch("/:_id/cancel", auth_middleware_1.attachUser, order_controller_1.default.cancelOrder);
router.patch("/:_id/soft-delete", auth_middleware_1.isAuthenticated, order_controller_1.default.softDeleteOrder);
router.patch("/:_id/status", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.updateOrderStatusSchema), order_controller_1.default.updateStatus);
exports.default = router;
//# sourceMappingURL=order.routes.js.map