"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.isAdmin = exports.isAuthorized = exports.attachUser = exports.isAuthenticated = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const user_model_1 = __importDefault(require("../models/user.model"));
const role_model_1 = __importDefault(require("../models/role.model"));
const catchAsync_1 = __importDefault(require("../utils/helper/catchAsync"));
exports.isAuthenticated = (0, catchAsync_1.default)(async (req, res, next) => {
    let token = req.cookies?.accessToken;
    if (!token && req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
        token = req.headers.authorization.split(" ")[1];
    }
    if (!token) {
        return res.status(401).json({ message: "You are not logged in. Please log in to get access." });
    }
    // Verify token
    let decoded;
    try {
        decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET);
    }
    catch (err) {
        return res.status(401).json({ message: "Invalid or expired token. Please log in again." });
    }
    // Check if user still exists
    const currentUser = await user_model_1.default.findOne({ _id: decoded.userId, isDeleted: false, userStatus: true });
    if (!currentUser) {
        return res.status(401).json({ message: "The user belonging to this token no longer exists." });
    }
    req.user = currentUser;
    next();
});
exports.attachUser = (0, catchAsync_1.default)(async (req, res, next) => {
    let token = req.cookies?.accessToken;
    if (!token && req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
        token = req.headers.authorization.split(" ")[1];
    }
    if (!token) {
        return next();
    }
    try {
        const decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET);
        const currentUser = await user_model_1.default.findOne({ _id: decoded.userId, isDeleted: false, userStatus: true });
        if (currentUser) {
            req.user = currentUser;
        }
        next();
    }
    catch (err) {
        // If token is invalid or expired, silently fail to attach user.
        // This allows public routes to fall back to guest behavior instead of breaking.
        return next();
    }
});
const isAuthorized = (requiredActionName) => {
    return (0, catchAsync_1.default)(async (req, res, next) => {
        const user = req.user;
        if (!user) {
            return res.status(401).json({ message: "Not authenticated" });
        }
        const role = await role_model_1.default.findById(user.userRole).populate("roleAction");
        if (!role || role.roleStatus === false) {
            return res.status(403).json({ message: "You do not have permission to perform this action. Role inactive or missing." });
        }
        const hasPermission = role.roleAction.some((action) => action.actionName === requiredActionName);
        if (!hasPermission) {
            return res.status(403).json({ message: "You do not have permission to perform this action." });
        }
        next();
    });
};
exports.isAuthorized = isAuthorized;
exports.isAdmin = (0, catchAsync_1.default)(async (req, res, next) => {
    const user = req.user;
    if (!user)
        return res.status(401).json({ message: "Not authenticated" });
    const role = await role_model_1.default.findById(user.userRole);
    if (!role || role.roleStatus === false) {
        return res.status(403).json({ message: "You do not have permission to perform this action. Role inactive or missing." });
    }
    // Check if role is admin
    if (role.roleName.toLowerCase() !== "admin") {
        return res.status(403).json({ message: "Admin access required." });
    }
    next();
});
//# sourceMappingURL=auth.middleware.js.map