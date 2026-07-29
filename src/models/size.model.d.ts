import mongoose from "mongoose";
export interface ISize extends mongoose.Document {
    sizeName: string;
    displayOrder: number;
    sizeStatus: boolean;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<ISize, {}, {}, {}, mongoose.Document<unknown, {}, ISize, {}, mongoose.DefaultSchemaOptions> & ISize & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, ISize>;
export default _default;
//# sourceMappingURL=size.model.d.ts.map