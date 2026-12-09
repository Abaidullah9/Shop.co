import mongoose from "mongoose";
import slugify from "slugify";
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
                colorId: { type: mongoose.Schema.Types.ObjectId, ref: "Color" },
                isPrimary: { type: Boolean, default: false },
            },
        ],
        categoryId: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
        brandId: { type: mongoose.Schema.Types.ObjectId, ref: "Brand", required: true },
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

export const generateUniqueProductSlug = async (
    ProductModel: mongoose.Model<IProduct>,
    productName: string,
    excludeId?: mongoose.Types.ObjectId | string
): Promise<string> => {
    const baseSlug = slugify(productName, { lower: true, strict: true }) || "product";
    let slug = baseSlug;
    let counter = 1;

    while (
        await ProductModel.exists(
            excludeId ? { slug, _id: { $ne: excludeId } } : { slug }
        )
    ) {
        slug = `${baseSlug}-${counter}`;
        counter++;
    }
    return slug;
};

productSchema.pre("save", async function () {
    if (this.isModified("productName")) {
        const ProductModel = this.constructor as mongoose.Model<IProduct>;
        this.slug = await generateUniqueProductSlug(ProductModel, this.productName, this._id);
    }
});

// Search and Performance Indexes
productSchema.index({ productName: "text", productDescription: "text" });
productSchema.index({ categoryId: 1 });
productSchema.index({ brandId: 1 });
productSchema.index({ isActive: 1, isDeleted: 1 });
productSchema.index({ createdAt: -1 });

export default mongoose.model<IProduct>("Product", productSchema);
