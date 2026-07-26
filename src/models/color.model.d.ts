import mongoose from "mongoose";
export interface IColor extends mongoose.Document {
    productColorName: string;
    hexCode: string;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<IColor, {}, {}, {}, mongoose.Document<unknown, {}, IColor, {}, mongoose.DefaultSchemaOptions> & IColor & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IColor>;
export default _default;
//# sourceMappingURL=color.model.d.ts.map