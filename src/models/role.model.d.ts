import mongoose from 'mongoose';
export interface IRole extends mongoose.Document {
    roleName: string;
    roleAction: mongoose.Types.ObjectId[];
    roleStatus: boolean;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<IRole, {}, {}, {}, mongoose.Document<unknown, {}, IRole, {}, mongoose.DefaultSchemaOptions> & IRole & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IRole>;
export default _default;
//# sourceMappingURL=role.model.d.ts.map