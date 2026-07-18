import { Router } from "express";
import { isAuthenticated, isAdmin, attachUser } from "../middlewares/auth.middleware";
import productVariantController from "../controllers/productVariant.controller";

const router = Router();

router.post("/", isAuthenticated, isAdmin, productVariantController.addProductVariant);
router.get("/", attachUser, productVariantController.getAllProductVariant);
router.get("/:_id", attachUser, productVariantController.getProductVariantById);
router.put("/:_id", isAuthenticated, isAdmin, productVariantController.updateProductVariant);
router.delete("/:_id", isAuthenticated, isAdmin, productVariantController.deleteProductVariant);
router.patch("/:_id/status", isAuthenticated, isAdmin, productVariantController.updateStatus);

export default router;
