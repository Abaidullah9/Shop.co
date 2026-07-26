import { CreateUserDto } from "../utils/dtos/dtos/user.dto";
import mongoose from "mongoose";
declare const registerUser: (userData: CreateUserDto) => Promise<{
    user: mongoose.Document<unknown, {}, import("../models/user.model").IUser, {}, mongoose.DefaultSchemaOptions> & import("../models/user.model").IUser & Required<{
        _id: mongoose.Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    };
    accessToken: string;
    refreshToken: string;
}>;
declare const loginUser: (userEmail: string, userPassword: string) => Promise<{
    user: mongoose.Document<unknown, {}, import("../models/user.model").IUser, {}, mongoose.DefaultSchemaOptions> & import("../models/user.model").IUser & Required<{
        _id: mongoose.Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    };
    accessToken: string;
    refreshToken: string;
    role: mongoose.Document<unknown, {}, import("../models/role.model").IRole, {}, mongoose.DefaultSchemaOptions> & import("../models/role.model").IRole & Required<{
        _id: mongoose.Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    };
}>;
declare const refreshAccessToken: (refreshToken: string) => Promise<{
    accessToken: string;
    refreshToken: string;
}>;
declare const logoutUser: (refreshToken?: string) => Promise<string>;
declare const updateUser: (_id: string, userName?: string, phoneNumber?: string, userPassword?: string, currentPassword?: string) => Promise<(mongoose.Document<unknown, {}, import("../models/user.model").IUser, {}, mongoose.DefaultSchemaOptions> & import("../models/user.model").IUser & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}) | null>;
declare const deleteUser: (_id: string) => Promise<mongoose.Document<unknown, {}, import("../models/user.model").IUser, {}, mongoose.DefaultSchemaOptions> & import("../models/user.model").IUser & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const updateRole: (_id: string, userRole: string) => Promise<mongoose.Document<unknown, {}, import("../models/user.model").IUser, {}, mongoose.DefaultSchemaOptions> & import("../models/user.model").IUser & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const getAllUser: (query?: {
    page?: string;
    limit?: string;
    search?: string;
}) => Promise<{
    totalItems: number;
    totalPages: number;
    currentPage: number;
    limit: number;
    hasNext: boolean;
    hasPrev: boolean;
    users: any[];
}>;
declare const getUserById: (_id: string) => Promise<(mongoose.Document<unknown, {}, import("../models/user.model").IUser, {}, mongoose.DefaultSchemaOptions> & import("../models/user.model").IUser & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}) | null>;
declare const getUserByEmail: (userEmail: string) => Promise<(mongoose.Document<unknown, {}, import("../models/user.model").IUser, {}, mongoose.DefaultSchemaOptions> & import("../models/user.model").IUser & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}) | null>;
declare const updateStatus: (_id: string, userStatus: boolean) => Promise<mongoose.Document<unknown, {}, import("../models/user.model").IUser, {}, mongoose.DefaultSchemaOptions> & import("../models/user.model").IUser & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const forgotPassword: (userEmail: string) => Promise<string>;
declare const resetPassword: (token: string, newPassword: string) => Promise<string>;
declare const _default: {
    registerUser: typeof registerUser;
    loginUser: typeof loginUser;
    refreshAccessToken: typeof refreshAccessToken;
    logoutUser: typeof logoutUser;
    updateUser: typeof updateUser;
    deleteUser: typeof deleteUser;
    updateRole: typeof updateRole;
    getAllUser: typeof getAllUser;
    getUserById: typeof getUserById;
    getUserByEmail: typeof getUserByEmail;
    updateStatus: typeof updateStatus;
    forgotPassword: typeof forgotPassword;
    resetPassword: typeof resetPassword;
};
export default _default;
//# sourceMappingURL=user.services.d.ts.map