import mongoose from "mongoose";
import { DressStyle } from "../utils/helper/constants/enum";
export interface IProduct extends mongoose.Document {
    productName: string;
    slug: string;
    productImages: {
        url: string;
        colorId?: mongoose.Types.ObjectId;
        isPrimary: boolean;
    }[];
    categoryId: mongoose.Types.ObjectId;
    brandId: mongoose.Types.ObjectId;
    averageRatings: number;
    ratingCount: number;
    productDescription: string;
    isActive: boolean;
    isDeleted: boolean;
    deactivatedDueToStock: boolean;
    isNewArrival: boolean;
    style?: DressStyle[];
    totalSold: number;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<IProduct, {}, {}, {}, mongoose.Document<unknown, {}, IProduct, {}, mongoose.DefaultSchemaOptions> & IProduct & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IProduct>;
export default _default;
//# sourceMappingURL=product.model.d.ts.map