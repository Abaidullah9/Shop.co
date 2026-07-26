import mongoose from "mongoose";
export interface IShippingAddress extends mongoose.Document {
    userId: mongoose.Types.ObjectId | null;
    phone: string;
    street: string;
    city: string;
    state: string;
    country: string;
    zipcode: string;
    isDefault: boolean;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<IShippingAddress, {}, {}, {}, mongoose.Document<unknown, {}, IShippingAddress, {}, mongoose.DefaultSchemaOptions> & IShippingAddress & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IShippingAddress>;
export default _default;
//# sourceMappingURL=shippingAddress.model.d.ts.map