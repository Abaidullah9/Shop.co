import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import userModel from "../models/user.model";
import roleModel from "../models/role.model";
import catchAsync from "../utils/helper/catchAsync";

declare global {
  namespace Express {
    export interface Request {
      user?: import("../models/user.model").IUser;
    }
  }
}

export const isAuthenticated = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  let token = req.cookies?.accessToken;

  if (!token && req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    return res.status(401).json({ message: "You are not logged in. Please log in to get access." });
  }

  // Verify token
  let decoded: jwt.JwtPayload;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET as string) as jwt.JwtPayload;
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token. Please log in again." });
  }

  // Check if user still exists
  const currentUser = await userModel.findOne({ _id: decoded.userId, isDeleted: false, userStatus: true });
  if (!currentUser) {
    return res.status(401).json({ message: "The user belonging to this token no longer exists." });
  }
  req.user = currentUser;
  next();
});

export const attachUser = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  let token = req.cookies?.accessToken;

  if (!token && req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as jwt.JwtPayload;
    const currentUser = await userModel.findOne({ _id: decoded.userId, isDeleted: false, userStatus: true });
    if (currentUser) {
      req.user = currentUser;
    }
    next();
  } catch (err) {
    // If token is invalid or expired, silently fail to attach user.
    // This allows public routes to fall back to guest behavior instead of breaking.
    return next();
  }
});

export const isAuthorized = (requiredActionName: string) => {
  return catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const user = req.user;

    if (!user) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    const role = await roleModel.findById(user.userRole).populate("roleAction");

    if (!role || role.roleStatus === false) {
      return res.status(403).json({ message: "You do not have permission to perform this action. Role inactive or missing." });
    }

    const hasPermission = (role.roleAction as unknown as { actionName: string }[]).some(
      (action) => action.actionName === requiredActionName
    );

    if (!hasPermission) {
      return res.status(403).json({ message: "You do not have permission to perform this action." });
    }

    next();
  });
};

export const isAdmin = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const user = req.user;
  if (!user) return res.status(401).json({ message: "Not authenticated" });

  const role = await roleModel.findById(user.userRole);
  if (!role || role.roleStatus === false) {
    return res.status(403).json({ message: "You do not have permission to perform this action. Role inactive or missing." });
  }

  // Check if role is admin
  if (role.roleName.toLowerCase() !== "admin") {
    return res.status(403).json({ message: "Admin access required." });
  }

  next();
});
