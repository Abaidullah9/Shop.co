"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const catchAsync_1 = __importDefault(require("../utils/helper/catchAsync"));
const user_services_1 = __importDefault(require("../services/user.services"));
const messages_1 = require("../utils/helper/constants/messages");
const enum_1 = require("../utils/helper/constants/enum");
const helper_functions_1 = __importDefault(require("../utils/helper/helper.functions"));
const cart_services_1 = __importDefault(require("../services/cart.services"));
const AppError_1 = require("../utils/helper/AppError");
const registerUser = (0, catchAsync_1.default)(async (req, res) => {
    const body = req.body;
    const result = await user_services_1.default.registerUser(body);
    helper_functions_1.default.setTokenCookies(res, result.accessToken, result.refreshToken);
    const guestUuid = req.cookies?.guestUuid;
    if (guestUuid) {
        await cart_services_1.default.mergeGuestCart(String(result.user._id), guestUuid);
        res.clearCookie("guestUuid");
    }
    res.status(enum_1.StatusCode.CREATED).json({ success: true, message: messages_1.MESSAGES.USER_REGISTERED_SUCCESSFULLY, data: result.user });
});
const loginUser = (0, catchAsync_1.default)(async (req, res) => {
    const { userEmail, userPassword, loginType } = req.body;
    const result = await user_services_1.default.loginUser(userEmail, userPassword);
    if (loginType === 'Admin' && result.role?.roleName !== 'Admin') {
        throw new AppError_1.AppError("Access denied. You do not have admin privileges.", enum_1.StatusCode.FORBIDDEN);
    }
    helper_functions_1.default.setTokenCookies(res, result.accessToken, result.refreshToken);
    const guestUuid = req.cookies?.guestUuid;
    if (guestUuid) {
        await cart_services_1.default.mergeGuestCart(String(result.user._id), guestUuid);
        res.clearCookie("guestUuid");
    }
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.USER_LOGGED_IN_SUCCESSFULLY, data: { user: result.user, role: result.role } });
});
const refreshAccessToken = (0, catchAsync_1.default)(async (req, res) => {
    const refreshToken = req.cookies?.refreshToken;
    const result = await user_services_1.default.refreshAccessToken(refreshToken);
    helper_functions_1.default.setTokenCookies(res, result.accessToken, result.refreshToken);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.TOKEN_REFRESHED_SUCCESSFULLY, data: null });
});
const deleteUser = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const result = await user_services_1.default.deleteUser(_id);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.USER_DELETED_SUCCESSFULLY, data: result });
});
const updateRole = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const { userRole } = req.body;
    const result = await user_services_1.default.updateRole(_id, userRole);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.USER_ROLE_UPDATED_SUCCESSFULLY, data: result });
});
const getAllUser = (0, catchAsync_1.default)(async (req, res) => {
    const query = req.query;
    const result = await user_services_1.default.getAllUser(query);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ALL_USERS_FETCHED_SUCCESSFULLY, data: result });
});
const getUserById = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const result = await user_services_1.default.getUserById(_id);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.USER_FETCHED_SUCCESSFULLY, data: result });
});
const getUserByEmail = (0, catchAsync_1.default)(async (req, res) => {
    const { userEmail } = req.params;
    const result = await user_services_1.default.getUserByEmail(userEmail);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.USER_FETCHED_SUCCESSFULLY, data: result });
});
const logoutUser = (0, catchAsync_1.default)(async (req, res) => {
    const refreshToken = req.cookies?.refreshToken;
    await user_services_1.default.logoutUser(refreshToken);
    helper_functions_1.default.clearTokenCookies(res);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.USER_LOGGED_OUT_SUCCESSFULLY, data: null });
});
const updateUser = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    if (req.user?._id?.toString() !== _id) {
        throw new AppError_1.AppError("Unauthorized to update this profile", enum_1.StatusCode.FORBIDDEN);
    }
    const { userName, phoneNumber, userPassword, currentPassword } = req.body;
    const result = await user_services_1.default.updateUser(_id, userName, phoneNumber, userPassword, currentPassword);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.USER_UPDATED_SUCCESSFULLY, data: result });
});
const updateStatus = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const { status } = req.body;
    const result = await user_services_1.default.updateStatus(_id, status);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.USER_STATUS_UPDATED_SUCCESSFULLY, data: result });
});
const forgotPassword = (0, catchAsync_1.default)(async (req, res) => {
    const { userEmail } = req.body;
    await user_services_1.default.forgotPassword(userEmail);
    // Regardless of result, send the same generic response to prevent email enumeration
    res.status(enum_1.StatusCode.OK).json({ success: true, message: "If this email exists, a reset link was sent.", data: null });
});
const resetPassword = (0, catchAsync_1.default)(async (req, res) => {
    const { token } = req.params;
    const { newPassword } = req.body;
    const result = await user_services_1.default.resetPassword(token, newPassword);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: result, data: null });
});
const getProfile = (0, catchAsync_1.default)(async (req, res) => {
    const userId = req.user?._id;
    if (!userId)
        return res.status(enum_1.StatusCode.UNAUTHORIZED).json({ success: false, message: "Not authenticated" });
    const userProfile = await user_services_1.default.getUserById(userId.toString());
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.USER_FETCHED_SUCCESSFULLY, data: userProfile });
});
const adminUpdateUser = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const { userName, userPassword } = req.body;
    // Don't require currentPassword for admin
    const result = await user_services_1.default.updateUser(_id, userName, undefined, userPassword, undefined);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.USER_UPDATED_SUCCESSFULLY, data: result });
});
exports.default = {
    registerUser,
    loginUser,
    refreshAccessToken,
    deleteUser,
    updateRole,
    getAllUser,
    getUserById,
    getUserByEmail,
    logoutUser,
    updateUser,
    updateStatus,
    forgotPassword,
    resetPassword,
    getProfile,
    adminUpdateUser
};
//# sourceMappingURL=user.controller.js.map