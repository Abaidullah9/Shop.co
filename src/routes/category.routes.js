"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const category_controller_1 = __importDefault(require("../controllers/category.controller"));
const validateResource_1 = require("../middlewares/validateResource");
const schemas_1 = require("../../shared/src/schemas");
const router = (0, express_1.Router)();
router.post("/", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.createCategorySchema), category_controller_1.default.addCategory);
router.get("/", auth_middleware_1.attachUser, category_controller_1.default.getAllCategory);
router.get("/:_id", auth_middleware_1.attachUser, category_controller_1.default.getCategoryById);
router.put("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.updateCategorySchema), category_controller_1.default.updateCategory);
router.delete("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, category_controller_1.default.deleteCategory);
exports.default = router;
//# sourceMappingURL=category.routes.js.map