import mongoose from "mongoose";

export interface IUser extends mongoose.Document {
    userName: string;
    userEmail: string;
    phoneNumber?: string;
    userPassword: string;
    userRole: mongoose.Types.ObjectId;
    userStatus: boolean;
    lastLogin?: Date;
    createdAt: Date;
    updatedAt: Date;
    resetPasswordToken?: string;
    resetPasswordExpires?: Date;
    refreshTokens: string[];
    isDeleted: boolean;
}

const userSchema = new mongoose.Schema(
    {
        userName: {
            type: String,
            required: [true, "User name is required"],
            unique: true,
            trim: true,
        },
        userEmail: {
            type: String,
            required: [true, "User email is required"],
            unique: true,
            lowercase: true,
            trim: true,
        },
        phoneNumber: {
            type: String,
            trim: true,
        },
        userPassword: {
            type: String,
            required: [true, "User password is required"],
            trim: true,
            select: false,
        },
        userRole: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Role",
            required: true,
        },
        userStatus: {
            type: Boolean,
            default: true,
        },
        lastLogin: {
            type: Date,
            default: Date.now,
        },
        resetPasswordToken: {
            type: String,
            select: false,
        },
        resetPasswordExpires: {
            type: Date,
            select: false,
        },
        refreshTokens: {
            type: [String],
            default: [],
            select: false,
        },
        isDeleted: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true }
);

userSchema.index({ isDeleted: 1, userStatus: 1 });

export default mongoose.model<IUser>("User", userSchema);
