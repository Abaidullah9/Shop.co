import { Router } from "express";
import { isAuthenticated, isAdmin } from "../middlewares/auth.middleware";
import roleController from "../controllers/role.controller";
import { validateResource } from "../middlewares/validateResource";
import { createRoleSchema, updateRoleSchema, updateStatusSchema } from "../utils/validations/schemas";

const router = Router();

router.post("/", isAuthenticated, isAdmin, validateResource(createRoleSchema), roleController.addRole);
router.get("/", isAuthenticated, isAdmin, roleController.getAllRole);
router.get("/:_id", isAuthenticated, isAdmin, roleController.getRoleById);
router.put("/:_id", isAuthenticated, isAdmin, validateResource(updateRoleSchema), roleController.updateRole);
router.delete("/:_id", isAuthenticated, isAdmin, roleController.deleteRole);
router.patch("/:_id/status", isAuthenticated, isAdmin, validateResource(updateStatusSchema), roleController.updateStatus);

export default router;
