import { Router } from "express";
import { isAuthenticated, isAdmin, attachUser } from "../middlewares/auth.middleware";
import saleController from "../controllers/sale.controller";

const router = Router();

router.post("/", isAuthenticated, isAdmin, saleController.addSale);
router.get("/", attachUser, saleController.getAllSale);
router.get("/:_id", attachUser, saleController.getSaleById);
router.put("/:_id", isAuthenticated, isAdmin, saleController.updateSale);
router.delete("/:_id", isAuthenticated, isAdmin, saleController.deleteSale);
router.patch("/:_id/status", isAuthenticated, isAdmin, saleController.updateStatus);

export default router;
