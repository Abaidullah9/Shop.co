import mongoose from "mongoose";
export interface IProductVariant extends mongoose.Document {
    productId: mongoose.Types.ObjectId;
    colorId: mongoose.Types.ObjectId;
    sizeId: mongoose.Types.ObjectId;
    sku: string;
    variantPrice: number;
    stockQuantity: number;
    isActive: boolean;
    deactivatedDueToStock: boolean;
    isDeleted: boolean;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<IProductVariant, {}, {}, {}, mongoose.Document<unknown, {}, IProductVariant, {}, mongoose.DefaultSchemaOptions> & IProductVariant & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IProductVariant>;
export default _default;
//# sourceMappingURL=productVariant.model.d.ts.map