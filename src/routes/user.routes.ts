import { Router } from "express";
import { isAuthenticated, isAdmin } from "../middlewares/auth.middleware";
import userController from "../controllers/user.controller";
import { loginLimiter, forgotPasswordLimiter, refreshTokenLimiter } from "../middlewares/rateLimiter";
import { validateResource } from "../middlewares/validateResource";
import { registerSchema, loginSchema, updateUserSchema, updateStatusSchema } from "../../shared/src/schemas";

const router = Router();

router.post("/", loginLimiter, validateResource(registerSchema), userController.registerUser);
router.post("/login", loginLimiter, validateResource(loginSchema), userController.loginUser);
router.post("/refresh-token", refreshTokenLimiter, userController.refreshAccessToken);
router.post("/forgot-password", forgotPasswordLimiter, userController.forgotPassword);
router.post("/reset-password/:token", userController.resetPassword);
router.post("/logout", userController.logoutUser);
router.get("/profile", isAuthenticated, userController.getProfile);
router.get("/userbyemail/:userEmail", isAuthenticated, isAdmin, userController.getUserByEmail);
router.get("/", isAuthenticated, isAdmin, userController.getAllUser);
router.get("/:_id", isAuthenticated, isAdmin, userController.getUserById);
router.put("/:_id/role", isAuthenticated, isAdmin, userController.updateRole);
router.put("/:_id", isAuthenticated, validateResource(updateUserSchema), userController.updateUser);
router.put("/admin/:_id", isAuthenticated, isAdmin, userController.adminUpdateUser);
router.patch("/:_id/status", isAuthenticated, isAdmin, validateResource(updateStatusSchema), userController.updateStatus);
router.delete("/:_id", isAuthenticated, isAdmin, userController.deleteUser);

export default router;
