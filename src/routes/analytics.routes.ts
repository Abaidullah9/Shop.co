import { Router } from "express";
import { isAuthenticated, isAdmin } from "../middlewares/auth.middleware";
import analyticsController from "../controllers/analytics.controller";

const router = Router();

// Public endpoints
router.get("/public-stats", analyticsController.getPublicStats);

// Protect all analytics routes to Admin only
router.use(isAuthenticated, isAdmin);

router.get("/overview", analyticsController.getOverview);
router.get("/sales-chart", analyticsController.getSalesChart);
router.get("/order-distribution", analyticsController.getOrderDistribution);
router.get("/top-products", analyticsController.getTopProducts);
router.get("/recent-orders", analyticsController.getRecentOrders);

export default router;
