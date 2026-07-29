"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const user_controller_1 = __importDefault(require("../controllers/user.controller"));
const rateLimiter_1 = require("../middlewares/rateLimiter");
const validateResource_1 = require("../middlewares/validateResource");
const schemas_1 = require("../../shared/src/schemas");
const router = (0, express_1.Router)();
router.post("/", rateLimiter_1.loginLimiter, (0, validateResource_1.validateResource)(schemas_1.registerSchema), user_controller_1.default.registerUser);
router.post("/login", rateLimiter_1.loginLimiter, (0, validateResource_1.validateResource)(schemas_1.loginSchema), user_controller_1.default.loginUser);
router.post("/refresh-token", rateLimiter_1.refreshTokenLimiter, user_controller_1.default.refreshAccessToken);
router.post("/forgot-password", rateLimiter_1.forgotPasswordLimiter, user_controller_1.default.forgotPassword);
router.post("/reset-password/:token", user_controller_1.default.resetPassword);
router.post("/logout", user_controller_1.default.logoutUser);
router.get("/profile", auth_middleware_1.isAuthenticated, user_controller_1.default.getProfile);
router.get("/userbyemail/:userEmail", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, user_controller_1.default.getUserByEmail);
router.get("/", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, user_controller_1.default.getAllUser);
router.get("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, user_controller_1.default.getUserById);
router.put("/:_id/role", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, user_controller_1.default.updateRole);
router.put("/:_id", auth_middleware_1.isAuthenticated, (0, validateResource_1.validateResource)(schemas_1.updateUserSchema), user_controller_1.default.updateUser);
router.put("/admin/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, user_controller_1.default.adminUpdateUser);
router.patch("/:_id/status", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.updateStatusSchema), user_controller_1.default.updateStatus);
router.delete("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, user_controller_1.default.deleteUser);
exports.default = router;
//# sourceMappingURL=user.routes.js.map