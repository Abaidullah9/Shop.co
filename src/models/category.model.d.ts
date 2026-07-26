import mongoose from "mongoose";
export interface ICategory extends mongoose.Document {
    categoryName: string;
    parentCategoryId?: mongoose.Types.ObjectId | null;
    categoryImage: string;
    categoryDescription?: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<ICategory, {}, {}, {}, mongoose.Document<unknown, {}, ICategory, {}, mongoose.DefaultSchemaOptions> & ICategory & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, ICategory>;
export default _default;
//# sourceMappingURL=category.model.d.ts.map