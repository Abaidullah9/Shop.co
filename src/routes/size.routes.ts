import { Router } from "express";
import { isAuthenticated, isAdmin, attachUser } from "../middlewares/auth.middleware";
import sizeController from "../controllers/size.controller";
import { validateResource } from "../middlewares/validateResource";
import { createSizeSchema, updateSizeSchema, updateStatusSchema } from "../utils/validations/schemas";

const router = Router();

router.post("/", isAuthenticated, isAdmin, validateResource(createSizeSchema), sizeController.addSize);
router.get("/", attachUser, sizeController.getAllSize);
router.get("/:_id", attachUser, sizeController.getSizeById);
router.put("/:_id", isAuthenticated, isAdmin, validateResource(updateSizeSchema), sizeController.updateSize);
router.delete("/:_id", isAuthenticated, isAdmin, sizeController.deleteSize);
router.patch("/:_id/status", isAuthenticated, isAdmin, validateResource(updateStatusSchema), sizeController.updateStatus);

export default router;
