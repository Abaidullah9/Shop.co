import userModel from "../models/user.model";
import shippingAddressModel from "../models/shippingAddress.model";
import { CreateUserDto } from "../utils/dtos/dtos/user.dto";
import roleModel from "../models/role.model";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import crypto from "crypto";
import tokenGenerators from "../utils/helper/helper.functions";
import { MESSAGES } from "../utils/helper/constants/messages";
import { AppError } from "../utils/helper/AppError";
import { StatusCode, OrderStatus, PaymentStatus } from "../utils/helper/constants/enum";
import { sendPasswordReset } from "../utils/helper/email.services";
import jwt from "jsonwebtoken";

const registerUser = async (userData: CreateUserDto) => {
    const { userName, userEmail, userPassword, userRole } = userData;
    if (!userName || !userEmail || !userPassword) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    const user = await userModel.findOne({ userEmail });
    if (user) throw new AppError(MESSAGES.USER_ALREADY_EXISTS, StatusCode.BAD_REQUEST);
    const hashedPassword = await bcrypt.hash(userPassword, 10);
    const defaultRole = await roleModel.findOne({ roleName: "Customer" });
    if (!defaultRole) throw new AppError(MESSAGES.DEFAULT_ROLE_NOT_FOUND, StatusCode.NOT_FOUND);
    // Ignore any userRole provided in body, force default Customer role
    const roleId = defaultRole._id;
    const newUser = await userModel.create({ userName, userEmail, userPassword: hashedPassword, userRole: new mongoose.Types.ObjectId(roleId as unknown as mongoose.Types.ObjectId) });

    const accessToken = tokenGenerators.generateAccessToken(String(newUser._id), String(newUser.userRole));
    const refreshToken = tokenGenerators.generateRefreshToken(String(newUser._id), String(newUser.userRole));
    
    newUser.refreshTokens.push(refreshToken);
    await newUser.save();

    return { user: newUser, accessToken, refreshToken };
}

const loginUser = async (userEmail: string, userPassword: string) => {
    if (!userEmail) throw new AppError(MESSAGES.MISSING_USER_EMAIL, StatusCode.BAD_REQUEST);
    if (!userPassword) throw new AppError(MESSAGES.MISSING_PASSWORD, StatusCode.BAD_REQUEST);
    const user = await userModel.findOne({ userEmail, isDeleted: false });
    if (!user) throw new AppError(MESSAGES.USER_NOT_FOUND, StatusCode.NOT_FOUND);

    if (user.userStatus === false) {
        throw new AppError(MESSAGES.USER_IS_INACTIVE, StatusCode.FORBIDDEN);
    }

    const roleAction = await roleModel.findById(user.userRole).populate("roleAction")
    if (!roleAction) {
        throw new AppError(MESSAGES.ROLE_NOT_FOUND, StatusCode.NOT_FOUND);
    }
    if (roleAction.roleStatus == false) {
        throw new AppError(MESSAGES.USER_IS_INACTIVE, StatusCode.FORBIDDEN);
    }
    const isPasswordValid = await bcrypt.compare(userPassword, user.userPassword);
    if (!isPasswordValid) throw new AppError(MESSAGES.WRONG_PASSWORD, StatusCode.UNAUTHORIZED);

    const accessToken = tokenGenerators.generateAccessToken(String(user._id), String(user.userRole));
    const refreshToken = tokenGenerators.generateRefreshToken(String(user._id), String(user.userRole));
    
    user.refreshTokens.push(refreshToken);
    if (user.refreshTokens.length > 5) {
        user.refreshTokens.splice(0, user.refreshTokens.length - 5);
    }
    (user as any).lastLogin = new Date();
    await user.save();

    return { user, accessToken, refreshToken, role: roleAction };
}

const refreshAccessToken = async (refreshToken: string) => {
    if (!refreshToken) throw new AppError(MESSAGES.NO_REFRESH_TOKEN, StatusCode.BAD_REQUEST);
    try {
        if (!process.env.JWT_REFRESH_SECRET) throw new AppError(MESSAGES.JWT_REFRESH_SECRET_MISSING, StatusCode.BAD_REQUEST);
        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET) as jwt.JwtPayload;
        
        // We first need the user's role to generate new tokens
        const user = await userModel.findById(decoded.userId);
        if (!user) throw new AppError(MESSAGES.USER_NOT_FOUND, StatusCode.NOT_FOUND);

        const newAccessToken = tokenGenerators.generateAccessToken(String(user._id), String(user.userRole));
        const newRefreshToken = tokenGenerators.generateRefreshToken(String(user._id), String(user.userRole));

        // Atomic swap of the old token for the new token
        const updatedUser = await userModel.findOneAndUpdate(
            { _id: user._id, refreshTokens: refreshToken },
            { 
                $pull: { refreshTokens: refreshToken },
                $push: { refreshTokens: newRefreshToken }
            },
            { returnDocument: 'after' }
        );

        if (!updatedUser) {
            // Token was valid (jwt.verify passed) but wasn't in the DB.
            // This means it was already used (Token reuse/theft scenario).
            // We must wipe all refresh tokens for this user.
            await userModel.findByIdAndUpdate(user._id, { $set: { refreshTokens: [] } });
            throw new AppError(MESSAGES.INVALID_REFRESH_TOKEN, StatusCode.BAD_REQUEST);
        }

        return { accessToken: newAccessToken, refreshToken: newRefreshToken };
    } catch (error) {
        if (error instanceof AppError) throw error;
        if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
            throw new AppError(MESSAGES.INVALID_REFRESH_TOKEN, StatusCode.BAD_REQUEST);
        }
        throw error;
    }
}

const logoutUser = async (refreshToken?: string) => {
    if (refreshToken) {
        try {
            if (process.env.JWT_REFRESH_SECRET) {
                const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET) as jwt.JwtPayload;
                const user = await userModel.findById(decoded.userId);
                if (user) {
                    user.refreshTokens = user.refreshTokens.filter(t => t !== refreshToken);
                    await user.save();
                }
            }
        } catch (error) {
            // Ignore invalid token on logout
        }
    }
    return "User Logged Out Successfully";
}
const updateUser = async (_id: string, userName?: string, phoneNumber?: string, userPassword?: string, currentPassword?: string) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    const user = await userModel.findById(_id);
    if (!user) throw new AppError(MESSAGES.USER_NOT_FOUND, StatusCode.NOT_FOUND);

    const updateData: any = {};
    if (userName) updateData.userName = userName;
    if (phoneNumber !== undefined) updateData.phoneNumber = phoneNumber;
    if (userPassword) {
        if (!currentPassword) {
            throw new AppError(MESSAGES.CURRENT_PASSWORD_REQUIRED, StatusCode.BAD_REQUEST);
        }
        const isMatch = await bcrypt.compare(currentPassword, user.userPassword);
        if (!isMatch) throw new AppError(MESSAGES.CURRENT_PASSWORD_INCORRECT, StatusCode.BAD_REQUEST);
        updateData.userPassword = await bcrypt.hash(userPassword, 10);
    }

    const updatedUser = await userModel.findByIdAndUpdate(_id, updateData, { returnDocument: 'after' }).select('-userPassword -refreshTokens -resetPasswordToken -resetPasswordExpires');
    return updatedUser;
}
const deleteUser = async (_id: string) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    // Soft delete user and clear refreshTokens to log them out
    const result = await userModel.findByIdAndUpdate(_id, { userStatus: false, isDeleted: true, refreshTokens: [] }, { returnDocument: 'after' });
    if (!result) throw new AppError(MESSAGES.USER_NOT_FOUND, StatusCode.NOT_FOUND);
    return result;

}
const updateRole = async (_id: string, userRole: string) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_USER_ID, StatusCode.BAD_REQUEST);
    if (!userRole) throw new AppError(MESSAGES.MISSING_ROLE_ID, StatusCode.BAD_REQUEST);
    const result = await userModel.findByIdAndUpdate(_id, { userRole }, { returnDocument: 'after' });
    if (!result) throw new AppError(MESSAGES.USER_NOT_FOUND, StatusCode.NOT_FOUND);
    return result;
}
const getAllUser = async (query: { page?: string; limit?: string; search?: string } = {}) => {
    const page = parseInt(query.page || '1', 10) || 1;
    const limit = parseInt(query.limit || '10', 10) || 10;
    const skip = (page - 1) * limit;

    const filterQuery: any = { isDeleted: false };
    if (query.search) {
        filterQuery.$or = [
            { userName: { $regex: query.search, $options: 'i' } },
            { userEmail: { $regex: query.search, $options: 'i' } }
        ];
    }

    const totalDocuments = await userModel.countDocuments(filterQuery);
    const result = await userModel.find(filterQuery)
        .select('-userPassword -refreshTokens -resetPasswordToken -resetPasswordExpires')
        .skip(skip)
        .limit(limit)
        .lean(); // Use lean to easily modify the returned objects
        
    // Fetch default shipping address for each user
    const usersWithPhone = await Promise.all(result.map(async (user: any) => {
        const defaultAddress = await shippingAddressModel.findOne({ userId: user._id, isDefault: true });
        if (defaultAddress) {
            user.phoneNumber = defaultAddress.phone;
        } else {
            // Fallback to any shipping address if no default
            const anyAddress = await shippingAddressModel.findOne({ userId: user._id });
            if (anyAddress) {
                user.phoneNumber = anyAddress.phone;
            } else {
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
}
const getUserById = async (_id: string) => {
    const result = await userModel.findOne({ _id, isDeleted: false })
        .select('-userPassword -refreshTokens -resetPasswordToken -resetPasswordExpires')
        .populate('userRole', 'roleName');
    return result;
}
const getUserByEmail = async (userEmail: string) => {
    const result = await userModel.findOne({ userEmail, isDeleted: false }).select('-userPassword -refreshTokens -resetPasswordToken -resetPasswordExpires');
    return result;
}
const updateStatus = async (_id: string, userStatus: boolean) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    const updatedUser = await userModel.findByIdAndUpdate(_id, { userStatus }, { returnDocument: 'after' });
    if (!updatedUser) throw new AppError(MESSAGES.USER_NOT_FOUND, StatusCode.NOT_FOUND);
    return updatedUser;
}

const forgotPassword = async (userEmail: string) => {
    if (!userEmail) throw new AppError(MESSAGES.MISSING_USER_EMAIL, StatusCode.BAD_REQUEST);
    const user = await userModel.findOne({ userEmail, isDeleted: false });
    if (!user) {
        // Return silently to prevent user enumeration
        return "If this email exists, a reset link was sent.";
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex");

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save();

    // Send real email via Nodemailer
    const resetLink = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/auth/reset-password/${resetToken}`;
    await sendPasswordReset(userEmail, resetLink);
    
    return "If this email exists, a reset link was sent.";
}

const resetPassword = async (token: string, newPassword: string) => {
    if (!token || !newPassword) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
    const user = await userModel.findOne({
        resetPasswordToken: hashedToken,
        resetPasswordExpires: { $gt: Date.now() },
        isDeleted: false
    });

    if (!user) throw new AppError(MESSAGES.INVALID_RESET_TOKEN, StatusCode.BAD_REQUEST);

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.refreshTokens = [];
    user.userPassword = hashedPassword;
    await user.save();
    
    // Unset the reset tokens without TS exactOptionalPropertyTypes errors
    await userModel.updateOne(
        { _id: user._id }, 
        { $unset: { resetPasswordToken: 1, resetPasswordExpires: 1 } }
    );

    return "Password has been successfully reset";
}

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
    resetPassword
}
