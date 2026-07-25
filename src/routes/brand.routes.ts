import { Router } from "express";
import { isAuthenticated, isAdmin, attachUser } from "../middlewares/auth.middleware";
import brandController from "../controllers/brand.controller";
import { validateResource } from "../middlewares/validateResource";
import { createBrandSchema, updateBrandSchema } from "../utils/validations/schemas";

const router = Router();

router.post("/", isAuthenticated, isAdmin, validateResource(createBrandSchema), brandController.addBrand);
router.get("/", attachUser, brandController.getAllBrand);
router.get("/:_id", attachUser, brandController.getBrandById);
router.put("/:_id", isAuthenticated, isAdmin, validateResource(updateBrandSchema), brandController.updateBrand);
router.delete("/:_id", isAuthenticated, isAdmin, brandController.deleteBrand);

export default router;
