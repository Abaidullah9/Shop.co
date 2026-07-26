import mongoose from "mongoose";
export interface ICart extends mongoose.Document {
    userId?: mongoose.Types.ObjectId | null;
    uuid?: string | null;
    products: {
        productId: mongoose.Types.ObjectId;
        productVariantStockId: mongoose.Types.ObjectId;
        productName: string;
        productImage: string;
        colorName: string;
        sizeName: string;
        variantPrice: number;
        quantityOrderedByUser: number;
        subtotal: number;
    }[];
    createdAt: Date;
    updatedAt: Date;
    expireAt?: Date;
}
declare const _default: mongoose.Model<ICart, {}, {}, {}, mongoose.Document<unknown, {}, ICart, {}, mongoose.DefaultSchemaOptions> & ICart & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, ICart>;
export default _default;
//# sourceMappingURL=cart.model.d.ts.map