"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const role_controller_1 = __importDefault(require("../controllers/role.controller"));
const validateResource_1 = require("../middlewares/validateResource");
const schemas_1 = require("../../shared/src/schemas");
const router = (0, express_1.Router)();
router.post("/", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.createRoleSchema), role_controller_1.default.addRole);
router.get("/", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, role_controller_1.default.getAllRole);
router.get("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, role_controller_1.default.getRoleById);
router.put("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.updateRoleSchema), role_controller_1.default.updateRole);
router.delete("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, role_controller_1.default.deleteRole);
router.patch("/:_id/status", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.updateStatusSchema), role_controller_1.default.updateStatus);
exports.default = router;
//# sourceMappingURL=role.routes.js.map