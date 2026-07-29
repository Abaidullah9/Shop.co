"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const userSchema = new mongoose_1.default.Schema({
    userName: {
        type: String,
        required: [true, "User name is required"],
        unique: true,
        trim: true
    },
    userEmail: {
        type: String,
        required: [true, "User email is required"],
        unique: true,
        trim: true
    },
    phoneNumber: {
        type: String,
        trim: true
    },
    userPassword: {
        type: String,
        required: [true, "User password is required"],
        trim: true
    },
    userRole: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: 'Role',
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
    },
    resetPasswordExpires: {
        type: Date
    },
    refreshTokens: {
        type: [String],
        default: []
    },
    isDeleted: {
        type: Boolean,
        default: false
    }
}, { timestamps: true });
exports.default = mongoose_1.default.model('User', userSchema);
//# sourceMappingURL=user.model.js.map