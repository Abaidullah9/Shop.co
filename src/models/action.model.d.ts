import mongoose from "mongoose";
export interface IAction extends mongoose.Document {
    actionName: string;
    actionDescription: string;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<IAction, {}, {}, {}, mongoose.Document<unknown, {}, IAction, {}, mongoose.DefaultSchemaOptions> & IAction & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IAction>;
export default _default;
//# sourceMappingURL=action.model.d.ts.map