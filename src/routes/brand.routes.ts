import { Router } from "express";
import { isAuthenticated, isAdmin, attachUser } from "../middlewares/auth.middleware";
import brandController from "../controllers/brand.controller";

const router = Router();

router.post("/", isAuthenticated, isAdmin, brandController.addBrand);
router.get("/", attachUser, brandController.getAllBrand);
router.get("/:_id", attachUser, brandController.getBrandById);
router.put("/:_id", isAuthenticated, isAdmin, brandController.updateBrand);
router.delete("/:_id", isAuthenticated, isAdmin, brandController.deleteBrand);

export default router;
