import userModel, { IUser } from "../models/user.model";
import shippingAddressModel from "../models/shippingAddress.model";
import { CreateUserDto } from "../utils/dtos/user.dto";
import roleModel from "../models/role.model";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import helperFunctions, {
    escapeRegex,
    hashToken,
    parsePagination,
    validateObjectId,
} from "../utils/helper/helper.functions";
import { MESSAGES } from "../utils/helper/constants/messages";
import { AppError } from "../utils/helper/AppError";
import { StatusCode } from "../utils/helper/constants/enum";
import { sendPasswordReset } from "../utils/helper/email.services";
import { env } from "../config/env.config";

const SAFE_USER_PROJECTION = "-userPassword -refreshTokens -resetPasswordToken -resetPasswordExpires";

// Precomputed bcrypt hash of a random string, used only for timing equalization on failed logins
const DUMMY_PASSWORD_HASH = "$2b$12$TdOwed3XFZSggsO1LOC10u1FJPMFzM42gJ8CuD/vZu/2TI7xbUlS.";

const sanitizeUser = (user: IUser) => {
    const obj = user.toObject();
    delete (obj as Record<string, unknown>).userPassword;
    delete (obj as Record<string, unknown>).refreshTokens;
    delete (obj as Record<string, unknown>).resetPasswordToken;
    delete (obj as Record<string, unknown>).resetPasswordExpires;
    return obj;
};

const registerUser = async (userData: CreateUserDto) => {
    const { userName, userEmail, userPassword } = userData;
    if (!userName || !userEmail || !userPassword) {
        throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    }

    const normalizedEmail = userEmail.trim().toLowerCase();
    const existing = await userModel.findOne({ userEmail: normalizedEmail });
    if (existing) throw new AppError(MESSAGES.USER_ALREADY_EXISTS, StatusCode.CONFLICT);

    const hashedPassword = await bcrypt.hash(userPassword, 12);
    const defaultRole = await roleModel.findOne({ roleName: "Customer" });
    if (!defaultRole) throw new AppError(MESSAGES.DEFAULT_ROLE_NOT_FOUND, StatusCode.NOT_FOUND);

    // Always enforce default Customer role on registration
    const newUser = await userModel.create({
        userName: userName.trim(),
        userEmail: normalizedEmail,
        userPassword: hashedPassword,
        userRole: new mongoose.Types.ObjectId(String(defaultRole._id)),
    });

    const accessToken = helperFunctions.generateAccessToken(String(newUser._id), String(newUser.userRole));
    const refreshToken = helperFunctions.generateRefreshToken(String(newUser._id), String(newUser.userRole));

    await userModel.updateOne(
        { _id: newUser._id },
        { $push: { refreshTokens: hashToken(refreshToken) } }
    );

    return { user: sanitizeUser(newUser), accessToken, refreshToken };
};

const loginUser = async (userEmail: string, userPassword: string) => {
    if (!userEmail) throw new AppError(MESSAGES.MISSING_USER_EMAIL, StatusCode.BAD_REQUEST);
    if (!userPassword) throw new AppError(MESSAGES.MISSING_PASSWORD, StatusCode.BAD_REQUEST);

    const normalizedEmail = userEmail.trim().toLowerCase();
    const user = await userModel
        .findOne({ userEmail: normalizedEmail, isDeleted: false })
        .select("+userPassword +refreshTokens");

    // Constant-shape invalid credentials error to prevent account enumeration
    if (!user) {
        // Dummy compare so missing-account timing matches wrong-password timing
        await bcrypt.compare(userPassword, DUMMY_PASSWORD_HASH);
        throw new AppError("Invalid email or password.", StatusCode.UNAUTHORIZED);
    }

    const isPasswordValid = await bcrypt.compare(userPassword, user.userPassword);
    if (!isPasswordValid) {
        throw new AppError("Invalid email or password.", StatusCode.UNAUTHORIZED);
    }

    if (user.userStatus === false) {
        throw new AppError(MESSAGES.USER_IS_INACTIVE, StatusCode.FORBIDDEN);
    }

    const roleAction = await roleModel.findById(user.userRole).populate("roleAction");
    if (!roleAction) {
        throw new AppError(MESSAGES.ROLE_NOT_FOUND, StatusCode.NOT_FOUND);
    }
    if (roleAction.roleStatus === false) {
        throw new AppError(MESSAGES.USER_IS_INACTIVE, StatusCode.FORBIDDEN);
    }

    const accessToken = helperFunctions.generateAccessToken(String(user._id), String(user.userRole));
    const refreshToken = helperFunctions.generateRefreshToken(String(user._id), String(user.userRole));
    const hashedRefresh = hashToken(refreshToken);

    const nextTokens = [...(user.refreshTokens || []), hashedRefresh].slice(-5);
    await userModel.updateOne(
        { _id: user._id },
        { $set: { refreshTokens: nextTokens, lastLogin: new Date() } }
    );

    return { user: sanitizeUser(user), accessToken, refreshToken, role: roleAction };
};

const refreshAccessToken = async (refreshToken: string) => {
    if (!refreshToken) throw new AppError(MESSAGES.NO_REFRESH_TOKEN, StatusCode.UNAUTHORIZED);

    try {
        const decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET, { algorithms: ["HS256"] }) as jwt.JwtPayload;

        const user = await userModel
            .findOne({ _id: decoded.userId, isDeleted: false, userStatus: true })
            .select("+refreshTokens");

        if (!user) {
            throw new AppError(MESSAGES.INVALID_REFRESH_TOKEN, StatusCode.UNAUTHORIZED);
        }

        const newAccessToken = helperFunctions.generateAccessToken(String(user._id), String(user.userRole));
        const newRefreshToken = helperFunctions.generateRefreshToken(String(user._id), String(user.userRole));

        const oldHashed = hashToken(refreshToken);
        const newHashed = hashToken(newRefreshToken);

        // Atomic single-operator token replacement (avoids MongoDB $pull + $push path conflict)
        const updatedUser = await userModel.findOneAndUpdate(
            { _id: user._id, refreshTokens: oldHashed },
            { $set: { "refreshTokens.$": newHashed } },
            { returnDocument: "after" }
        );

        if (!updatedUser) {
            // Token passed JWT verification but is no longer in DB (possible reuse/theft) — revoke all sessions
            await userModel.updateOne({ _id: user._id }, { $set: { refreshTokens: [] } });
            throw new AppError(MESSAGES.INVALID_REFRESH_TOKEN, StatusCode.UNAUTHORIZED);
        }

        return { accessToken: newAccessToken, refreshToken: newRefreshToken };
    } catch (error) {
        if (error instanceof AppError) throw error;
        if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
            throw new AppError(MESSAGES.INVALID_REFRESH_TOKEN, StatusCode.UNAUTHORIZED);
        }
        throw error;
    }
};

const logoutUser = async (refreshToken?: string) => {
    if (refreshToken) {
        try {
            const decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET, { algorithms: ["HS256"] }) as jwt.JwtPayload;
            const hashed = hashToken(refreshToken);
            await userModel.updateOne(
                { _id: decoded.userId },
                { $pull: { refreshTokens: { $in: [hashed, refreshToken] } } }
            );
        } catch {
            // Ignore invalid/expired token on logout
        }
    }
    return "User Logged Out Successfully";
};

const updateUser = async (
    _id: string,
    userName?: string,
    phoneNumber?: string,
    userPassword?: string,
    currentPassword?: string,
    skipCurrentPasswordCheck = false
) => {
    validateObjectId(_id, "user ID");

    const user = await userModel.findOne({ _id, isDeleted: false }).select("+userPassword");
    if (!user) throw new AppError(MESSAGES.USER_NOT_FOUND, StatusCode.NOT_FOUND);

    const updateData: Record<string, unknown> = {};
    if (userName) updateData.userName = userName.trim();
    if (phoneNumber !== undefined) updateData.phoneNumber = phoneNumber;

    if (userPassword) {
        if (!skipCurrentPasswordCheck) {
            if (!currentPassword) {
                throw new AppError(MESSAGES.CURRENT_PASSWORD_REQUIRED, StatusCode.BAD_REQUEST);
            }
            const isMatch = await bcrypt.compare(currentPassword, user.userPassword);
            if (!isMatch) throw new AppError(MESSAGES.CURRENT_PASSWORD_INCORRECT, StatusCode.BAD_REQUEST);
        }
        updateData.userPassword = await bcrypt.hash(userPassword, 12);
        // Revoke existing sessions on password change
        updateData.refreshTokens = [];
    }

    const updatedUser = await userModel
        .findByIdAndUpdate(_id, updateData, { returnDocument: "after", runValidators: true })
        .select(SAFE_USER_PROJECTION);
    return updatedUser;
};

const deleteUser = async (_id: string) => {
    validateObjectId(_id, "user ID");
    const result = await userModel
        .findByIdAndUpdate(
            _id,
            { userStatus: false, isDeleted: true, refreshTokens: [] },
            { returnDocument: "after" }
        )
        .select(SAFE_USER_PROJECTION);
    if (!result) throw new AppError(MESSAGES.USER_NOT_FOUND, StatusCode.NOT_FOUND);
    return result;
};

const updateRole = async (_id: string, userRole: string) => {
    validateObjectId(_id, "user ID");
    validateObjectId(userRole, "role ID");

    const roleExists = await roleModel.findById(userRole);
    if (!roleExists) throw new AppError(MESSAGES.ROLE_NOT_FOUND, StatusCode.NOT_FOUND);

    const result = await userModel
        .findByIdAndUpdate(_id, { userRole }, { returnDocument: "after", runValidators: true })
        .select(SAFE_USER_PROJECTION)
        .populate("userRole", "roleName");
    if (!result) throw new AppError(MESSAGES.USER_NOT_FOUND, StatusCode.NOT_FOUND);
    return result;
};

const getAllUser = async (query: { page?: string; limit?: string; search?: string } = {}) => {
    const { page, limit, skip } = parsePagination(query.page, query.limit, 10, 100);

    const filterQuery: Record<string, unknown> = { isDeleted: false };
    if (query.search && query.search.trim()) {
        const safeRegex = new RegExp(escapeRegex(query.search.trim()), "i");
        filterQuery.$or = [{ userName: safeRegex }, { userEmail: safeRegex }];
    }

    const [totalDocuments, users] = await Promise.all([
        userModel.countDocuments(filterQuery),
        userModel
            .find(filterQuery)
            .select(SAFE_USER_PROJECTION)
            .populate("userRole", "roleName")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
    ]);

    // Single batched address lookup instead of N+1 queries per user
    const userIds = users.map((u) => u._id);
    const addresses = userIds.length
        ? await shippingAddressModel
              .find({ userId: { $in: userIds } })
              .select("userId phone isDefault")
              .lean()
        : [];

    const phoneByUserId = new Map<string, string>();
    for (const addr of addresses) {
        const uid = String(addr.userId);
        if (addr.isDefault || !phoneByUserId.has(uid)) {
            phoneByUserId.set(uid, addr.phone);
        }
    }

    const usersWithPhone = users.map((user) => ({
        ...user,
        phoneNumber: user.phoneNumber || phoneByUserId.get(String(user._id)) || null,
    }));

    const totalPages = Math.ceil(totalDocuments / limit);

    return {
        totalItems: totalDocuments,
        totalPages,
        currentPage: page,
        limit,
        hasNext: page < totalPages,
        hasPrev: page > 1,
        users: usersWithPhone,
    };
};

const getUserById = async (_id: string) => {
    validateObjectId(_id, "user ID");
    return userModel
        .findOne({ _id, isDeleted: false })
        .select(SAFE_USER_PROJECTION)
        .populate("userRole", "roleName");
};

const getUserByEmail = async (userEmail: string) => {
    return userModel
        .findOne({ userEmail: userEmail.trim().toLowerCase(), isDeleted: false })
        .select(SAFE_USER_PROJECTION);
};

const updateStatus = async (_id: string, userStatus: boolean) => {
    validateObjectId(_id, "user ID");
    const update: Record<string, unknown> = { userStatus };
    if (userStatus === false) {
        update.refreshTokens = [];
    }

    const updatedUser = await userModel
        .findByIdAndUpdate(_id, update, { returnDocument: "after", runValidators: true })
        .select(SAFE_USER_PROJECTION);
    if (!updatedUser) throw new AppError(MESSAGES.USER_NOT_FOUND, StatusCode.NOT_FOUND);
    return updatedUser;
};

const forgotPassword = async (userEmail: string) => {
    if (!userEmail) throw new AppError(MESSAGES.MISSING_USER_EMAIL, StatusCode.BAD_REQUEST);

    const normalizedEmail = userEmail.trim().toLowerCase();
    const user = await userModel.findOne({ userEmail: normalizedEmail, isDeleted: false });
    if (!user) {
        return "If this email exists, a reset link was sent.";
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const hashedToken = hashToken(resetToken);

    await userModel.updateOne(
        { _id: user._id },
        {
            $set: {
                resetPasswordToken: hashedToken,
                resetPasswordExpires: new Date(Date.now() + 60 * 60 * 1000),
            },
        }
    );

    const resetLink = `${env.FRONTEND_URL}/auth/reset-password/${resetToken}`;
    await sendPasswordReset(normalizedEmail, resetLink);

    return "If this email exists, a reset link was sent.";
};

const resetPassword = async (token: string, newPassword: string) => {
    if (!token || !newPassword) {
        throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    }

    const hashedToken = hashToken(token);
    const user = await userModel
        .findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: new Date() },
            isDeleted: false,
        })
        .select("+resetPasswordToken +resetPasswordExpires +refreshTokens");

    if (!user) throw new AppError(MESSAGES.INVALID_RESET_TOKEN, StatusCode.BAD_REQUEST);

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await userModel.updateOne(
        { _id: user._id },
        {
            $set: { userPassword: hashedPassword, refreshTokens: [] },
            $unset: { resetPasswordToken: 1, resetPasswordExpires: 1 },
        }
    );

    return "Password has been successfully reset";
};

export default {
    registerUser,
    loginUser,
    refreshAccessToken,
    logoutUser,
    updateUser,
    deleteUser,
    updateRole,
    getAllUser,
    getUserById,
    getUserByEmail,
    updateStatus,
    forgotPassword,
    resetPassword,
};
