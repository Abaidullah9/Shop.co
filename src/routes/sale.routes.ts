import { Router } from "express";
import { isAuthenticated, isAdmin, attachUser } from "../middlewares/auth.middleware";
import saleController from "../controllers/sale.controller";
import { validateResource } from "../middlewares/validateResource";
import { createSaleSchema, updateSaleSchema, updateStatusSchema } from "../utils/validations/schemas";

const router = Router();

router.post("/", isAuthenticated, isAdmin, validateResource(createSaleSchema), saleController.addSale);
router.get("/", attachUser, saleController.getAllSale);
router.get("/:_id", attachUser, saleController.getSaleById);
router.put("/:_id", isAuthenticated, isAdmin, validateResource(updateSaleSchema), saleController.updateSale);
router.delete("/:_id", isAuthenticated, isAdmin, saleController.deleteSale);
router.patch("/:_id/status", isAuthenticated, isAdmin, validateResource(updateStatusSchema), saleController.updateStatus);

export default router;
