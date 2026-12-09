import mongoose from "mongoose";
import { DiscountType, ApplyOnType } from "../utils/helper/constants/enum";
import { MESSAGES } from "../utils/helper/constants/messages";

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

const saleSchema = new mongoose.Schema(
    {
        saleName: { type: String, required: [true, MESSAGES.SALE_NAME_IS_REQUIRED] },
        saleDescription: { type: String },
        discountType: { type: String, enum: Object.values(DiscountType), required: true },
        discountValue: { type: Number, required: true },
        applyOn: { type: String, enum: Object.values(ApplyOnType), required: true },
        productIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
        categoryIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Category" }],
        brandIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Brand" }],
        startDate: { type: Date, required: true },
        endDate: { type: Date, required: true },
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
);

saleSchema.index({ isActive: 1, startDate: 1, endDate: 1 });

export default mongoose.model<ISale>("Sale", saleSchema);
