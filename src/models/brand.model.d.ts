import mongoose from "mongoose";
export interface IBrand extends mongoose.Document {
    brandName: string;
    brandDescription?: string;
    brandImage?: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<IBrand, {}, {}, {}, mongoose.Document<unknown, {}, IBrand, {}, mongoose.DefaultSchemaOptions> & IBrand & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IBrand>;
export default _default;
//# sourceMappingURL=brand.model.d.ts.map