import { Router } from "express";
import { isAuthenticated, isAdmin } from "../middlewares/auth.middleware";
import userController from "../controllers/user.controller";
import { loginLimiter, forgotPasswordLimiter, refreshTokenLimiter } from "../middlewares/rateLimiter";
import { validateResource } from "../middlewares/validateResource";
import {
    registerSchema,
    loginSchema,
    updateUserSchema,
    updateStatusSchema,
    forgotPasswordSchema,
    resetPasswordSchema,
    adminUpdateUserSchema,
    updateUserRoleSchema,
    objectIdParamSchema,
} from "../../shared/src/schemas";

const router = Router();

router.post("/", loginLimiter, validateResource(registerSchema), userController.registerUser);
router.post("/login", loginLimiter, validateResource(loginSchema), userController.loginUser);
router.post("/refresh-token", refreshTokenLimiter, userController.refreshAccessToken);
router.post("/forgot-password", forgotPasswordLimiter, validateResource(forgotPasswordSchema), userController.forgotPassword);
router.post("/reset-password/:token", validateResource(resetPasswordSchema), userController.resetPassword);
router.post("/logout", userController.logoutUser);
router.get("/profile", isAuthenticated, userController.getProfile);
router.get("/userbyemail/:userEmail", isAuthenticated, isAdmin, userController.getUserByEmail);
router.get("/", isAuthenticated, isAdmin, userController.getAllUser);
router.get("/:_id", isAuthenticated, isAdmin, validateResource(objectIdParamSchema), userController.getUserById);
router.put("/:_id/role", isAuthenticated, isAdmin, validateResource(updateUserRoleSchema), userController.updateRole);
router.put("/:_id", isAuthenticated, validateResource(objectIdParamSchema), validateResource(updateUserSchema), userController.updateUser);
router.put("/admin/:_id", isAuthenticated, isAdmin, validateResource(adminUpdateUserSchema), userController.adminUpdateUser);
router.patch("/:_id/status", isAuthenticated, isAdmin, validateResource(updateStatusSchema), userController.updateStatus);
router.delete("/:_id", isAuthenticated, isAdmin, validateResource(objectIdParamSchema), userController.deleteUser);

export default router;
