import { Router } from "express";
import { isAuthenticated, isAdmin, attachUser } from "../middlewares/auth.middleware";
import sizeController from "../controllers/size.controller";

const router = Router();

router.post("/", isAuthenticated, isAdmin, sizeController.addSize);
router.get("/", attachUser, sizeController.getAllSize);
router.get("/:_id", attachUser, sizeController.getSizeById);
router.put("/:_id", isAuthenticated, isAdmin, sizeController.updateSize);
router.delete("/:_id", isAuthenticated, isAdmin, sizeController.deleteSize);
router.patch("/:_id/status", isAuthenticated, isAdmin, sizeController.updateStatus);

export default router;
