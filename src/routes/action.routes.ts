import { Router } from "express";
import { isAuthenticated, isAdmin } from "../middlewares/auth.middleware";
import actionController from "../controllers/action.controller";

const router = Router();

router.post("/", isAuthenticated, isAdmin, actionController.addAction);
router.get("/", isAuthenticated, isAdmin, actionController.getAllAction);
router.get("/:_id", isAuthenticated, isAdmin, actionController.getActionById);
router.put("/:_id", isAuthenticated, isAdmin, actionController.updateAction);
router.delete("/:_id", isAuthenticated, isAdmin, actionController.deleteAction);

export default router;
