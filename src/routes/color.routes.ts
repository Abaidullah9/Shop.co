import { Router } from "express";
import { isAuthenticated, isAdmin } from "../middlewares/auth.middleware";
import colorController from "../controllers/color.controller";

const router = Router();

router.post("/", isAuthenticated, isAdmin, colorController.addColor);
router.get("/", colorController.getAllColor);
router.get("/:_id", colorController.getColorById);
router.put("/:_id", isAuthenticated, isAdmin, colorController.updateColor);
router.delete("/:_id", isAuthenticated, isAdmin, colorController.deleteColor);

export default router;
