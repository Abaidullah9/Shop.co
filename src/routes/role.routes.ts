import { Router } from "express";
import { isAuthenticated, isAdmin } from "../middlewares/auth.middleware";
import roleController from "../controllers/role.controller";

const router = Router();

router.post("/", isAuthenticated, isAdmin, roleController.addRole);
router.get("/", isAuthenticated, isAdmin, roleController.getAllRole);
router.get("/:_id", isAuthenticated, isAdmin, roleController.getRoleById);
router.put("/:_id", isAuthenticated, isAdmin, roleController.updateRole);
router.delete("/:_id", isAuthenticated, isAdmin, roleController.deleteRole);
router.patch("/:_id/status", isAuthenticated, isAdmin, roleController.updateStatus);

export default router;
