import mongoose from "mongoose";
import { DiscountType, ApplyOnType } from '../utils/helper/constants/enum';
export interface ISale extends mongoose.Document {
    saleName: string;
    saleDescription?: string;
    discountType: DiscountType;
    discountValue: number;
    applyOn: ApplyOnType;
    productIds?: mongoose.Types.ObjectId[];
    categoryIds?: mongoose.Types.ObjectId[];
    brandIds?: mongoose.Types.ObjectId[];
    startDate: Date;
    endDate: Date;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<ISale, {}, {}, {}, mongoose.Document<unknown, {}, ISale, {}, mongoose.DefaultSchemaOptions> & ISale & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, ISale>;
export default _default;
//# sourceMappingURL=sale.model.d.ts.map