import { Router } from "express";
import { isAuthenticated, isAdmin, attachUser } from "../middlewares/auth.middleware";
import productVariantController from "../controllers/productVariant.controller";
import { validateResource } from "../middlewares/validateResource";
import { createVariantSchema, updateVariantSchema, updateStatusSchema } from "../utils/validations/schemas";

const router = Router();

router.post("/", isAuthenticated, isAdmin, validateResource(createVariantSchema), productVariantController.addProductVariant);
router.get("/", attachUser, productVariantController.getAllProductVariant);
router.get("/:_id", attachUser, productVariantController.getProductVariantById);
router.put("/:_id", isAuthenticated, isAdmin, validateResource(updateVariantSchema), productVariantController.updateProductVariant);
router.delete("/:_id", isAuthenticated, isAdmin, productVariantController.deleteProductVariant);
router.patch("/:_id/status", isAuthenticated, isAdmin, validateResource(updateStatusSchema), productVariantController.updateStatus);

export default router;
