import mongoose from "mongoose";
import { DressStyle } from "../utils/helper/constants/enum";
import { MESSAGES } from "../utils/helper/constants/messages";

export interface IProduct extends mongoose.Document {
    productName: string;
    productImages: { url: string; colorId?: mongoose.Types.ObjectId; isPrimary: boolean }[];
    categoryId: mongoose.Types.ObjectId;
    brandId: mongoose.Types.ObjectId;
    averageRatings: number;
    ratingCount: number;
    productDescription: string;
    isActive: boolean;
    deactivatedDueToStock: boolean;
    isNewArrival: boolean;
    style?: DressStyle[];
    totalSold: number;
    createdAt: Date;
    updatedAt: Date;
}

const productSchema = new mongoose.Schema(
    {
        productName: { type: String, required: [true, MESSAGES.PRODUCT_NAME_IS_REQUIRED] },
        productImages: [
            {
                url: { type: String, required: true },
                colorId : {type : mongoose.Schema.Types.ObjectId, ref : 'Color'},
                isPrimary: { type: Boolean, default: false },
            },
        ],
        categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
        brandId: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand', required: true },
        averageRatings: { type: Number, default: 0 },
        ratingCount: { type: Number, default: 0 },
        productDescription: { type: String, required: [true, MESSAGES.PRODUCT_DESCRIPTION_IS_REQUIRED] },
        isActive: { type: Boolean, default: true },
        deactivatedDueToStock: { type: Boolean, default: false },
        isNewArrival: { type: Boolean, default: false },
        style: [{ type: String, enum: Object.values(DressStyle) }],
        totalSold: { type: Number, default: 0 },
    },
    { timestamps: true }
);
export default mongoose.model<IProduct>('Product',productSchema);
