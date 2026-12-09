import { Router } from "express";
import { isAuthenticated, isAdmin } from "../middlewares/auth.middleware";
import actionController from "../controllers/action.controller";
import { validateResource } from "../middlewares/validateResource";
import {
    createActionSchema,
    updateActionSchema,
    objectIdParamSchema,
} from "../../shared/src/schemas";

const router = Router();

router.post("/", isAuthenticated, isAdmin, validateResource(createActionSchema), actionController.addAction);
router.get("/", isAuthenticated, isAdmin, actionController.getAllAction);
router.get("/:_id", isAuthenticated, isAdmin, validateResource(objectIdParamSchema), actionController.getActionById);
router.put("/:_id", isAuthenticated, isAdmin, validateResource(updateActionSchema), actionController.updateAction);
router.delete("/:_id", isAuthenticated, isAdmin, validateResource(objectIdParamSchema), actionController.deleteAction);

export default router;
