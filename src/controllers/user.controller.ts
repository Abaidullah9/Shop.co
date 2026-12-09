import { Request, Response } from "express";
import catchAsync from "../utils/helper/catchAsync";
import { CreateUserDto } from "../utils/dtos/user.dto";
import userServices from "../services/user.services";
import { MESSAGES } from "../utils/helper/constants/messages";
import { StatusCode } from "../utils/helper/constants/enum";
import helperFunctions from "../utils/helper/helper.functions";
import cartServices from "../services/cart.services";
import { AppError } from "../utils/helper/AppError";

const registerUser = catchAsync(async (req: Request, res: Response) => {
    const body: CreateUserDto = req.body;
    const result = await userServices.registerUser(body);

    helperFunctions.setTokenCookies(res, result.accessToken, result.refreshToken);

    const guestUuid = req.cookies?.guestUuid as string | undefined;
    if (guestUuid) {
        await cartServices.mergeGuestCart(String(result.user._id), guestUuid);
        helperFunctions.clearGuestUuidCookie(res);
    }

    res.status(StatusCode.CREATED).json({
        success: true,
        message: MESSAGES.USER_REGISTERED_SUCCESSFULLY,
        data: result.user,
    });
});

const loginUser = catchAsync(async (req: Request, res: Response) => {
    const { userEmail, userPassword, loginType } = req.body;
    const result = await userServices.loginUser(userEmail, userPassword);

    if (loginType === "Admin" && result.role?.roleName?.toLowerCase() !== "admin") {
        throw new AppError("Access denied. You do not have admin privileges.", StatusCode.FORBIDDEN);
    }

    helperFunctions.setTokenCookies(res, result.accessToken, result.refreshToken);

    const guestUuid = req.cookies?.guestUuid as string | undefined;
    if (guestUuid) {
        await cartServices.mergeGuestCart(String(result.user._id), guestUuid);
        helperFunctions.clearGuestUuidCookie(res);
    }

    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.USER_LOGGED_IN_SUCCESSFULLY,
        data: { user: result.user, role: result.role },
    });
});

const refreshAccessToken = catchAsync(async (req: Request, res: Response) => {
    const refreshToken = req.cookies?.refreshToken as string;
    const result = await userServices.refreshAccessToken(refreshToken);

    helperFunctions.setTokenCookies(res, result.accessToken, result.refreshToken);

    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.TOKEN_REFRESHED_SUCCESSFULLY,
        data: null,
    });
});

const deleteUser = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const result = await userServices.deleteUser(_id as string);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.USER_DELETED_SUCCESSFULLY,
        data: result,
    });
});

const updateRole = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const { userRole } = req.body;
    const result = await userServices.updateRole(_id as string, userRole);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.USER_ROLE_UPDATED_SUCCESSFULLY,
        data: result,
    });
});

const getAllUser = catchAsync(async (req: Request, res: Response) => {
    const query = req.query as { page?: string; limit?: string; search?: string };
    const result = await userServices.getAllUser(query);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.ALL_USERS_FETCHED_SUCCESSFULLY,
        data: result,
    });
});

const getUserById = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const result = await userServices.getUserById(_id as string);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.USER_FETCHED_SUCCESSFULLY,
        data: result,
    });
});

const getUserByEmail = catchAsync(async (req: Request, res: Response) => {
    const { userEmail } = req.params;
    const result = await userServices.getUserByEmail(userEmail as string);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.USER_FETCHED_SUCCESSFULLY,
        data: result,
    });
});

const logoutUser = catchAsync(async (req: Request, res: Response) => {
    const refreshToken = req.cookies?.refreshToken as string | undefined;
    await userServices.logoutUser(refreshToken);
    helperFunctions.clearTokenCookies(res);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.USER_LOGGED_OUT_SUCCESSFULLY,
        data: null,
    });
});

const updateUser = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    if (req.user?._id?.toString() !== _id) {
        throw new AppError("Unauthorized to update this profile", StatusCode.FORBIDDEN);
    }
    const { userName, phoneNumber, userPassword, currentPassword } = req.body;
    const result = await userServices.updateUser(
        _id as string,
        userName,
        phoneNumber,
        userPassword,
        currentPassword
    );
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.USER_UPDATED_SUCCESSFULLY,
        data: result,
    });
});

const updateStatus = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const status = (req.body.status ?? req.body.isActive) as boolean;
    const result = await userServices.updateStatus(_id as string, status);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.USER_STATUS_UPDATED_SUCCESSFULLY,
        data: result,
    });
});

const forgotPassword = catchAsync(async (req: Request, res: Response) => {
    const { userEmail } = req.body;
    await userServices.forgotPassword(userEmail);
    res.status(StatusCode.OK).json({
        success: true,
        message: "If this email exists, a reset link was sent.",
        data: null,
    });
});

const resetPassword = catchAsync(async (req: Request, res: Response) => {
    const { token } = req.params;
    const { newPassword } = req.body;
    const result = await userServices.resetPassword(token as string, newPassword);
    res.status(StatusCode.OK).json({ success: true, message: result, data: null });
});

const getProfile = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user?._id;
    if (!userId) {
        return res
            .status(StatusCode.UNAUTHORIZED)
            .json({ success: false, message: "Not authenticated", data: null });
    }
    const userProfile = await userServices.getUserById(userId.toString());
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.USER_FETCHED_SUCCESSFULLY,
        data: userProfile,
    });
});

const adminUpdateUser = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const { userName, userPassword } = req.body;
    const result = await userServices.updateUser(
        _id as string,
        userName,
        undefined,
        userPassword,
        undefined,
        true
    );
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.USER_UPDATED_SUCCESSFULLY,
        data: result,
    });
});

export default {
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
    adminUpdateUser,
};
