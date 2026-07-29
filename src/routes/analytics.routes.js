"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const analytics_controller_1 = __importDefault(require("../controllers/analytics.controller"));
const router = (0, express_1.Router)();
// Public endpoints
router.get("/public-stats", analytics_controller_1.default.getPublicStats);
// Protect all analytics routes to Admin only
router.use(auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin);
router.get("/overview", analytics_controller_1.default.getOverview);
router.get("/sales-chart", analytics_controller_1.default.getSalesChart);
router.get("/order-distribution", analytics_controller_1.default.getOrderDistribution);
router.get("/top-products", analytics_controller_1.default.getTopProducts);
router.get("/recent-orders", analytics_controller_1.default.getRecentOrders);
exports.default = router;
//# sourceMappingURL=analytics.routes.js.map