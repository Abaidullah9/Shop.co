import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import userModel, { IUser } from "../models/user.model";
import roleModel from "../models/role.model";
import catchAsync from "../utils/helper/catchAsync";
import { env } from "../config/env.config";
import { StatusCode } from "../utils/helper/constants/enum";

declare global {
    namespace Express {
        export interface Request {
            user?: IUser;
            isAdmin?: boolean;
            rawBody?: Buffer;
        }
    }
}

interface PopulatedRole {
    _id: unknown;
    roleName: string;
    roleStatus?: boolean;
    roleAction?: { actionName: string }[];
}

const extractToken = (req: Request): string | undefined => {
    const cookieToken = req.cookies?.accessToken as string | undefined;
    if (cookieToken) return cookieToken;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
        return authHeader.slice(7).trim();
    }
    return undefined;
};

const loadUserAndAdminFlag = async (userId: string): Promise<{ user: IUser; isAdmin: boolean } | null> => {
    const currentUser = await userModel
        .findOne({ _id: userId, isDeleted: false, userStatus: true })
        .populate("userRole", "roleName roleStatus");

    if (!currentUser) return null;

    const populatedRole = currentUser.userRole as unknown as PopulatedRole | null;
    const isAdmin = Boolean(
        populatedRole &&
            populatedRole.roleStatus !== false &&
            typeof populatedRole.roleName === "string" &&
            populatedRole.roleName.toLowerCase() === "admin"
    );

    return { user: currentUser, isAdmin };
};

export const isAuthenticated = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const token = extractToken(req);

    if (!token) {
        return res.status(StatusCode.UNAUTHORIZED).json({
            success: false,
            message: "You are not logged in. Please log in to get access.",
            data: null,
        });
    }

    let decoded: jwt.JwtPayload;
    try {
        decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] }) as jwt.JwtPayload;
    } catch {
        return res.status(StatusCode.UNAUTHORIZED).json({
            success: false,
            message: "Invalid or expired token. Please log in again.",
            data: null,
        });
    }

    const loaded = await loadUserAndAdminFlag(String(decoded.userId));
    if (!loaded) {
        return res.status(StatusCode.UNAUTHORIZED).json({
            success: false,
            message: "The user belonging to this token no longer exists or is inactive.",
            data: null,
        });
    }

    req.user = loaded.user;
    req.isAdmin = loaded.isAdmin;
    next();
});

export const attachUser = catchAsync(async (req: Request, _res: Response, next: NextFunction) => {
    const token = extractToken(req);
    req.isAdmin = false;

    if (!token) {
        return next();
    }

    try {
        const decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] }) as jwt.JwtPayload;
        const loaded = await loadUserAndAdminFlag(String(decoded.userId));
        if (loaded) {
            req.user = loaded.user;
            req.isAdmin = loaded.isAdmin;
        }
    } catch {
        // Silently fall back to guest behavior on invalid/expired token for public routes.
    }

    next();
});

export const isAuthorized = (requiredActionName: string) => {
    return catchAsync(async (req: Request, res: Response, next: NextFunction) => {
        const user = req.user;

        if (!user) {
            return res.status(StatusCode.UNAUTHORIZED).json({
                success: false,
                message: "Not authenticated.",
                data: null,
            });
        }

        const roleId =
            typeof user.userRole === "object" && user.userRole !== null && "_id" in user.userRole
                ? (user.userRole as unknown as PopulatedRole)._id
                : user.userRole;

        const role = await roleModel.findById(roleId).populate("roleAction");

        if (!role || role.roleStatus === false) {
            return res.status(StatusCode.FORBIDDEN).json({
                success: false,
                message: "You do not have permission to perform this action. Role inactive or missing.",
                data: null,
            });
        }

        const hasPermission = (role.roleAction as unknown as { actionName: string }[]).some(
            (action) => action.actionName === requiredActionName
        );

        if (!hasPermission) {
            return res.status(StatusCode.FORBIDDEN).json({
                success: false,
                message: "You do not have permission to perform this action.",
                data: null,
            });
        }

        next();
    });
};

export const isAdmin = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
        return res.status(StatusCode.UNAUTHORIZED).json({
            success: false,
            message: "Not authenticated.",
            data: null,
        });
    }

    if (!req.isAdmin) {
        return res.status(StatusCode.FORBIDDEN).json({
            success: false,
            message: "Admin access required.",
            data: null,
        });
    }

    next();
});
