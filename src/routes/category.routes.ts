import { Router } from "express";
import { isAuthenticated, isAdmin, attachUser } from "../middlewares/auth.middleware";
import categoryController from "../controllers/category.controller";
import { validateResource } from "../middlewares/validateResource";
import { createCategorySchema, updateCategorySchema } from "../utils/validations/schemas";

const router = Router();

router.post("/", isAuthenticated, isAdmin, validateResource(createCategorySchema), categoryController.addCategory);
router.get("/", attachUser, categoryController.getAllCategory);
router.get("/:_id", attachUser, categoryController.getCategoryById);
router.put("/:_id", isAuthenticated, isAdmin, validateResource(updateCategorySchema), categoryController.updateCategory);
router.delete("/:_id", isAuthenticated, isAdmin, categoryController.deleteCategory);

export default router;
