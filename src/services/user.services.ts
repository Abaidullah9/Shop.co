import userModel from "../models/user.model";
import { CreateUserDto } from "../utils/dtos/dtos/user.dto";
import roleModel from "../models/role.model";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import crypto from "crypto";
import tokenGenerators from "../utils/helper/helper.functions"
import { MESSAGES } from "../utils/helper/constants/messages";
import jwt from "jsonwebtoken";

const registerUser = async (userData: CreateUserDto) => {
    const { userName, userEmail, userPassword, userRole } = userData;
    if (!userName || !userEmail || !userPassword) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);
    const user = await userModel.findOne({ userEmail });
    if (user) throw new Error(MESSAGES.USER_ALREADY_EXISTS);
    const hashedPassword = await bcrypt.hash(userPassword, 10);
    const defaultRole = await roleModel.findOne({ roleName: "Customer" });
    if (!defaultRole) throw new Error(MESSAGES.DEFAULT_ROLE_NOT_FOUND);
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
    if (!userEmail) throw new Error(MESSAGES.MISSING_USER_EMAIL);
    if (!userPassword) throw new Error(MESSAGES.MISSING_PASSWORD);
    const user = await userModel.findOne({ userEmail, isDeleted: false });
    if (!user) throw new Error(MESSAGES.USER_NOT_FOUND);

    if (user.userStatus === false) {
        throw new Error(MESSAGES.USER_IS_INACTIVE);
    }

    const roleAction = await roleModel.findById(user.userRole).populate("roleAction")
    if (!roleAction) {
        throw new Error(MESSAGES.ROLE_NOT_FOUND);
    }
    if (roleAction.roleStatus == false) {
        throw new Error(MESSAGES.USER_IS_INACTIVE);
    }
    const isPasswordValid = await bcrypt.compare(userPassword, user.userPassword);
    if (!isPasswordValid) throw new Error(MESSAGES.WRONG_PASSWORD);

    const accessToken = tokenGenerators.generateAccessToken(String(user._id), String(user.userRole));
    const refreshToken = tokenGenerators.generateRefreshToken(String(user._id), String(user.userRole));
    
    user.refreshTokens.push(refreshToken);
    if (user.refreshTokens.length > 5) {
        user.refreshTokens.splice(0, user.refreshTokens.length - 5);
    }
    await user.save();

    return { user, accessToken, refreshToken, role: roleAction };
}

const refreshAccessToken = async (refreshToken: string) => {
    if (!refreshToken) throw new Error(MESSAGES.NO_REFRESH_TOKEN);
    try {
        if (!process.env.JWT_REFRESH_SECRET) throw new Error(MESSAGES.JWT_REFRESH_SECRET_MISSING);
        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET) as jwt.JwtPayload;
        
        // We first need the user's role to generate new tokens
        const user = await userModel.findById(decoded.userId);
        if (!user) throw new Error(MESSAGES.USER_NOT_FOUND);

        const newAccessToken = tokenGenerators.generateAccessToken(String(user._id), String(user.userRole));
        const newRefreshToken = tokenGenerators.generateRefreshToken(String(user._id), String(user.userRole));

        // Atomic swap of the old token for the new token
        const updatedUser = await userModel.findOneAndUpdate(
            { _id: user._id, refreshTokens: refreshToken },
            { 
                $pull: { refreshTokens: refreshToken },
                $push: { refreshTokens: newRefreshToken }
            },
            { new: true }
        );

        if (!updatedUser) {
            // Token was valid (jwt.verify passed) but wasn't in the DB.
            // This means it was already used (Token reuse/theft scenario).
            // We must wipe all refresh tokens for this user.
            await userModel.findByIdAndUpdate(user._id, { $set: { refreshTokens: [] } });
            throw new Error(MESSAGES.INVALID_REFRESH_TOKEN);
        }

        return { accessToken: newAccessToken, refreshToken: newRefreshToken };
    } catch (error) {
        throw new Error(MESSAGES.INVALID_REFRESH_TOKEN);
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
const updateUser = async (_id: string, userName?: string, userPassword?: string, currentPassword?: string) => {
    if (!_id) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);
    
    const user = await userModel.findById(_id);
    if (!user) throw new Error(MESSAGES.USER_NOT_FOUND);

    const updateData: any = {};
    if (userName) updateData.userName = userName;
    if (userPassword) {
        if (!currentPassword) {
            throw new Error(MESSAGES.CURRENT_PASSWORD_REQUIRED);
        }
        const isMatch = await bcrypt.compare(currentPassword, user.userPassword);
        if (!isMatch) throw new Error(MESSAGES.CURRENT_PASSWORD_INCORRECT);
        updateData.userPassword = await bcrypt.hash(userPassword, 10);
    }

    const updatedUser = await userModel.findByIdAndUpdate(_id, updateData, { new: true }).select('-userPassword -refreshTokens -resetPasswordToken -resetPasswordExpires');
    return updatedUser;
}
const deleteUser = async (_id: string) => {
    if (!_id) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);
    // Soft delete user and clear refreshTokens to log them out
    const result = await userModel.findByIdAndUpdate(_id, { userStatus: false, isDeleted: true, refreshTokens: [] }, { new: true });
    if (!result) throw new Error(MESSAGES.USER_NOT_FOUND);
    return result;

}
const updateRole = async (_id: string, userRole: string) => {
    if (!_id) throw new Error(MESSAGES.MISSING_USER_ID);
    if (!userRole) throw new Error(MESSAGES.MISSING_ROLE_ID);
    const result = await userModel.findByIdAndUpdate(_id, { userRole }, { new: true });
    if (!result) throw new Error(MESSAGES.USER_NOT_FOUND);
    return result;
}
const getAllUser = async () => {
    const result = await userModel.find({ isDeleted: false }).select('-userPassword -refreshTokens -resetPasswordToken -resetPasswordExpires');
    return result;
}
const getUserById = async (_id: string) => {
    const result = await userModel.findOne({ _id, isDeleted: false }).select('-userPassword -refreshTokens -resetPasswordToken -resetPasswordExpires');
    return result;
}
const getUserByEmail = async (userEmail: string) => {
    const result = await userModel.findOne({ userEmail, isDeleted: false }).select('-userPassword -refreshTokens -resetPasswordToken -resetPasswordExpires');
    return result;
}
const updateStatus = async (_id: string, userStatus: boolean) => {
    if (!_id) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);
    const updatedUser = await userModel.findByIdAndUpdate(_id, { userStatus }, { new: true });
    if (!updatedUser) throw new Error(MESSAGES.USER_NOT_FOUND);
    return updatedUser;
}

const forgotPassword = async (userEmail: string) => {
    if (!userEmail) throw new Error(MESSAGES.MISSING_USER_EMAIL);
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

    // In a real app, send email here. Mocking for now:
    console.log(`Mock Email sent to ${userEmail} with token: ${resetToken}`);
    
    return "If this email exists, a reset link was sent.";
}

const resetPassword = async (token: string, newPassword: string) => {
    if (!token || !newPassword) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);
    
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
    const user = await userModel.findOne({
        resetPasswordToken: hashedToken,
        resetPasswordExpires: { $gt: Date.now() },
        isDeleted: false
    });

    if (!user) throw new Error(MESSAGES.INVALID_RESET_TOKEN);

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
