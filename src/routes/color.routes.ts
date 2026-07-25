import { Router } from "express";
import { isAuthenticated, isAdmin } from "../middlewares/auth.middleware";
import colorController from "../controllers/color.controller";
import { validateResource } from "../middlewares/validateResource";
import { createColorSchema, updateColorSchema } from "../utils/validations/schemas";

const router = Router();

router.post("/", isAuthenticated, isAdmin, validateResource(createColorSchema), colorController.addColor);
router.get("/", colorController.getAllColor);
router.get("/:_id", colorController.getColorById);
router.put("/:_id", isAuthenticated, isAdmin, validateResource(updateColorSchema), colorController.updateColor);
router.delete("/:_id", isAuthenticated, isAdmin, colorController.deleteColor);

export default router;
