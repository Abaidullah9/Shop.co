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
declare const _default: mongoose.Model<IUser, {}, {}, {}, mongoose.Document<unknown, {}, IUser, {}, mongoose.DefaultSchemaOptions> & IUser & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IUser>;
export default _default;
//# sourceMappingURL=user.model.d.ts.map