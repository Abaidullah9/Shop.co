"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const user_model_1 = __importDefault(require("../models/user.model"));
const shippingAddress_model_1 = __importDefault(require("../models/shippingAddress.model"));
const role_model_1 = __importDefault(require("../models/role.model"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const mongoose_1 = __importDefault(require("mongoose"));
const crypto_1 = __importDefault(require("crypto"));
const helper_functions_1 = __importDefault(require("../utils/helper/helper.functions"));
const messages_1 = require("../utils/helper/constants/messages");
const AppError_1 = require("../utils/helper/AppError");
const enum_1 = require("../utils/helper/constants/enum");
const email_services_1 = require("../utils/helper/email.services");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const registerUser = async (userData) => {
    const { userName, userEmail, userPassword, userRole } = userData;
    if (!userName || !userEmail || !userPassword)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const user = await user_model_1.default.findOne({ userEmail });
    if (user)
        throw new AppError_1.AppError(messages_1.MESSAGES.USER_ALREADY_EXISTS, enum_1.StatusCode.BAD_REQUEST);
    const hashedPassword = await bcryptjs_1.default.hash(userPassword, 10);
    const defaultRole = await role_model_1.default.findOne({ roleName: "Customer" });
    if (!defaultRole)
        throw new AppError_1.AppError(messages_1.MESSAGES.DEFAULT_ROLE_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    // Ignore any userRole provided in body, force default Customer role
    const roleId = defaultRole._id;
    const newUser = await user_model_1.default.create({ userName, userEmail, userPassword: hashedPassword, userRole: new mongoose_1.default.Types.ObjectId(roleId) });
    const accessToken = helper_functions_1.default.generateAccessToken(String(newUser._id), String(newUser.userRole));
    const refreshToken = helper_functions_1.default.generateRefreshToken(String(newUser._id), String(newUser.userRole));
    newUser.refreshTokens.push(refreshToken);
    await newUser.save();
    return { user: newUser, accessToken, refreshToken };
};
const loginUser = async (userEmail, userPassword) => {
    if (!userEmail)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_USER_EMAIL, enum_1.StatusCode.BAD_REQUEST);
    if (!userPassword)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_PASSWORD, enum_1.StatusCode.BAD_REQUEST);
    const user = await user_model_1.default.findOne({ userEmail, isDeleted: false });
    if (!user)
        throw new AppError_1.AppError(messages_1.MESSAGES.USER_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    if (user.userStatus === false) {
        throw new AppError_1.AppError(messages_1.MESSAGES.USER_IS_INACTIVE, enum_1.StatusCode.FORBIDDEN);
    }
    const roleAction = await role_model_1.default.findById(user.userRole).populate("roleAction");
    if (!roleAction) {
        throw new AppError_1.AppError(messages_1.MESSAGES.ROLE_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    }
    if (roleAction.roleStatus == false) {
        throw new AppError_1.AppError(messages_1.MESSAGES.USER_IS_INACTIVE, enum_1.StatusCode.FORBIDDEN);
    }
    const isPasswordValid = await bcryptjs_1.default.compare(userPassword, user.userPassword);
    if (!isPasswordValid)
        throw new AppError_1.AppError(messages_1.MESSAGES.WRONG_PASSWORD, enum_1.StatusCode.UNAUTHORIZED);
    const accessToken = helper_functions_1.default.generateAccessToken(String(user._id), String(user.userRole));
    const refreshToken = helper_functions_1.default.generateRefreshToken(String(user._id), String(user.userRole));
    user.refreshTokens.push(refreshToken);
    if (user.refreshTokens.length > 5) {
        user.refreshTokens.splice(0, user.refreshTokens.length - 5);
    }
    user.lastLogin = new Date();
    await user.save();
    return { user, accessToken, refreshToken, role: roleAction };
};
const refreshAccessToken = async (refreshToken) => {
    if (!refreshToken)
        throw new AppError_1.AppError(messages_1.MESSAGES.NO_REFRESH_TOKEN, enum_1.StatusCode.BAD_REQUEST);
    try {
        if (!process.env.JWT_REFRESH_SECRET)
            throw new AppError_1.AppError(messages_1.MESSAGES.JWT_REFRESH_SECRET_MISSING, enum_1.StatusCode.BAD_REQUEST);
        const decoded = jsonwebtoken_1.default.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
        // We first need the user's role to generate new tokens
        const user = await user_model_1.default.findById(decoded.userId);
        if (!user)
            throw new AppError_1.AppError(messages_1.MESSAGES.USER_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
        const newAccessToken = helper_functions_1.default.generateAccessToken(String(user._id), String(user.userRole));
        const newRefreshToken = helper_functions_1.default.generateRefreshToken(String(user._id), String(user.userRole));
        // Atomic swap of the old token for the new token
        const updatedUser = await user_model_1.default.findOneAndUpdate({ _id: user._id, refreshTokens: refreshToken }, {
            $pull: { refreshTokens: refreshToken },
            $push: { refreshTokens: newRefreshToken }
        }, { returnDocument: 'after' });
        if (!updatedUser) {
            // Token was valid (jwt.verify passed) but wasn't in the DB.
            // This means it was already used (Token reuse/theft scenario).
            // We must wipe all refresh tokens for this user.
            await user_model_1.default.findByIdAndUpdate(user._id, { $set: { refreshTokens: [] } });
            throw new AppError_1.AppError(messages_1.MESSAGES.INVALID_REFRESH_TOKEN, enum_1.StatusCode.BAD_REQUEST);
        }
        return { accessToken: newAccessToken, refreshToken: newRefreshToken };
    }
    catch (error) {
        if (error instanceof AppError_1.AppError)
            throw error;
        if (error instanceof jsonwebtoken_1.default.JsonWebTokenError || error instanceof jsonwebtoken_1.default.TokenExpiredError) {
            throw new AppError_1.AppError(messages_1.MESSAGES.INVALID_REFRESH_TOKEN, enum_1.StatusCode.BAD_REQUEST);
        }
        throw error;
    }
};
const logoutUser = async (refreshToken) => {
    if (refreshToken) {
        try {
            if (process.env.JWT_REFRESH_SECRET) {
                const decoded = jsonwebtoken_1.default.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
                const user = await user_model_1.default.findById(decoded.userId);
                if (user) {
                    user.refreshTokens = user.refreshTokens.filter(t => t !== refreshToken);
                    await user.save();
                }
            }
        }
        catch (error) {
            // Ignore invalid token on logout
        }
    }
    return "User Logged Out Successfully";
};
const updateUser = async (_id, userName, phoneNumber, userPassword, currentPassword) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const user = await user_model_1.default.findById(_id);
    if (!user)
        throw new AppError_1.AppError(messages_1.MESSAGES.USER_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    const updateData = {};
    if (userName)
        updateData.userName = userName;
    if (phoneNumber !== undefined)
        updateData.phoneNumber = phoneNumber;
    if (userPassword) {
        if (!currentPassword) {
            throw new AppError_1.AppError(messages_1.MESSAGES.CURRENT_PASSWORD_REQUIRED, enum_1.StatusCode.BAD_REQUEST);
        }
        const isMatch = await bcryptjs_1.default.compare(currentPassword, user.userPassword);
        if (!isMatch)
            throw new AppError_1.AppError(messages_1.MESSAGES.CURRENT_PASSWORD_INCORRECT, enum_1.StatusCode.BAD_REQUEST);
        updateData.userPassword = await bcryptjs_1.default.hash(userPassword, 10);
    }
    const updatedUser = await user_model_1.default.findByIdAndUpdate(_id, updateData, { returnDocument: 'after' }).select('-userPassword -refreshTokens -resetPasswordToken -resetPasswordExpires');
    return updatedUser;
};
const deleteUser = async (_id) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    // Soft delete user and clear refreshTokens to log them out
    const result = await user_model_1.default.findByIdAndUpdate(_id, { userStatus: false, isDeleted: true, refreshTokens: [] }, { returnDocument: 'after' });
    if (!result)
        throw new AppError_1.AppError(messages_1.MESSAGES.USER_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return result;
};
const updateRole = async (_id, userRole) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_USER_ID, enum_1.StatusCode.BAD_REQUEST);
    if (!userRole)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_ROLE_ID, enum_1.StatusCode.BAD_REQUEST);
    const result = await user_model_1.default.findByIdAndUpdate(_id, { userRole }, { returnDocument: 'after' });
    if (!result)
        throw new AppError_1.AppError(messages_1.MESSAGES.USER_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return result;
};
const getAllUser = async (query = {}) => {
    const page = parseInt(query.page || '1', 10) || 1;
    const limit = parseInt(query.limit || '10', 10) || 10;
    const skip = (page - 1) * limit;
    const filterQuery = { isDeleted: false };
    if (query.search) {
        filterQuery.$or = [
            { userName: { $regex: query.search, $options: 'i' } },
            { userEmail: { $regex: query.search, $options: 'i' } }
        ];
    }
    const totalDocuments = await user_model_1.default.countDocuments(filterQuery);
    const result = await user_model_1.default.find(filterQuery)
        .select('-userPassword -refreshTokens -resetPasswordToken -resetPasswordExpires')
        .skip(skip)
        .limit(limit)
        .lean(); // Use lean to easily modify the returned objects
    // Fetch default shipping address for each user
    const usersWithPhone = await Promise.all(result.map(async (user) => {
        const defaultAddress = await shippingAddress_model_1.default.findOne({ userId: user._id, isDefault: true });
        if (defaultAddress) {
            user.phoneNumber = defaultAddress.phone;
        }
        else {
            // Fallback to any shipping address if no default
            const anyAddress = await shippingAddress_model_1.default.findOne({ userId: user._id });
            if (anyAddress) {
                user.phoneNumber = anyAddress.phone;
            }
            else {
                user.phoneNumber = null;
            }
        }
        return user;
    }));
    const totalPages = Math.ceil(totalDocuments / limit);
    return {
        totalItems: totalDocuments,
        totalPages,
        currentPage: page,
        limit,
        hasNext: page < totalPages,
        hasPrev: page > 1,
        users: usersWithPhone
    };
};
const getUserById = async (_id) => {
    const result = await user_model_1.default.findOne({ _id, isDeleted: false })
        .select('-userPassword -refreshTokens -resetPasswordToken -resetPasswordExpires')
        .populate('userRole', 'roleName');
    return result;
};
const getUserByEmail = async (userEmail) => {
    const result = await user_model_1.default.findOne({ userEmail, isDeleted: false }).select('-userPassword -refreshTokens -resetPasswordToken -resetPasswordExpires');
    return result;
};
const updateStatus = async (_id, userStatus) => {
    if (!_id)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const updatedUser = await user_model_1.default.findByIdAndUpdate(_id, { userStatus }, { returnDocument: 'after' });
    if (!updatedUser)
        throw new AppError_1.AppError(messages_1.MESSAGES.USER_NOT_FOUND, enum_1.StatusCode.NOT_FOUND);
    return updatedUser;
};
const forgotPassword = async (userEmail) => {
    if (!userEmail)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_USER_EMAIL, enum_1.StatusCode.BAD_REQUEST);
    const user = await user_model_1.default.findOne({ userEmail, isDeleted: false });
    if (!user) {
        // Return silently to prevent user enumeration
        return "If this email exists, a reset link was sent.";
    }
    const resetToken = crypto_1.default.randomBytes(32).toString("hex");
    const hashedToken = crypto_1.default.createHash("sha256").update(resetToken).digest("hex");
    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save();
    // Send real email via Nodemailer
    const resetLink = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/auth/reset-password/${resetToken}`;
    await (0, email_services_1.sendPasswordReset)(userEmail, resetLink);
    return "If this email exists, a reset link was sent.";
};
const resetPassword = async (token, newPassword) => {
    if (!token || !newPassword)
        throw new AppError_1.AppError(messages_1.MESSAGES.MISSING_REQUIRED_FIELDS, enum_1.StatusCode.BAD_REQUEST);
    const hashedToken = crypto_1.default.createHash("sha256").update(token).digest("hex");
    const user = await user_model_1.default.findOne({
        resetPasswordToken: hashedToken,
        resetPasswordExpires: { $gt: Date.now() },
        isDeleted: false
    });
    if (!user)
        throw new AppError_1.AppError(messages_1.MESSAGES.INVALID_RESET_TOKEN, enum_1.StatusCode.BAD_REQUEST);
    const hashedPassword = await bcryptjs_1.default.hash(newPassword, 10);
    user.refreshTokens = [];
    user.userPassword = hashedPassword;
    await user.save();
    // Unset the reset tokens without TS exactOptionalPropertyTypes errors
    await user_model_1.default.updateOne({ _id: user._id }, { $unset: { resetPasswordToken: 1, resetPasswordExpires: 1 } });
    return "Password has been successfully reset";
};
exports.default = {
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
    resetPassword
};
//# sourceMappingURL=user.services.js.map