import mongoose from "mongoose";
import { DressStyle } from "../utils/helper/constants/enum";
import { MESSAGES } from "../utils/helper/constants/messages";

export interface IProduct extends mongoose.Document {
    productName: string;
    slug: string;
    productImages: { url: string; colorId?: mongoose.Types.ObjectId; isPrimary: boolean }[];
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

const productSchema = new mongoose.Schema(
    {
        productName: { type: String, required: [true, MESSAGES.PRODUCT_NAME_IS_REQUIRED] },
        slug: { type: String, unique: true },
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
        isDeleted: { type: Boolean, default: false },
        deactivatedDueToStock: { type: Boolean, default: false },
        isNewArrival: { type: Boolean, default: false },
        style: [{ type: String, enum: Object.values(DressStyle) }],
        totalSold: { type: Number, default: 0 },
    },
    { timestamps: true, optimisticConcurrency: true }
);

import slugify from 'slugify';

productSchema.pre('save', async function () {
    if (this.isModified('productName')) {
        let baseSlug = slugify(this.productName, { lower: true, strict: true });
        let slug = baseSlug;
        let counter = 1;
        
        // Loop to find a unique slug
        // Note: this.constructor returns the model
        const ProductModel = this.constructor as mongoose.Model<any>;
        while (await ProductModel.exists({ slug, _id: { $ne: this._id } })) {
            slug = `${baseSlug}-${counter}`;
            counter++;
        }
        this.slug = slug;
    }
});

// Search and Performance Indexes
productSchema.index({ productName: 'text', productDescription: 'text' });
productSchema.index({ slug: 1 });
productSchema.index({ categoryId: 1 });
productSchema.index({ brandId: 1 });
productSchema.index({ isActive: 1, isDeleted: 1 });
productSchema.index({ createdAt: -1 });

export default mongoose.model<IProduct>('Product', productSchema);
