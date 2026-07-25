import mongoose from "mongoose";
import { MESSAGES } from "../utils/helper/constants/messages";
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

const productVariantSchema= new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    colorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Color', required: true },
    sizeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Size', required: true },
    sku: { type: String, required: [true, MESSAGES.SKU_IS_REQUIRED], unique: true },
    variantPrice: { type: Number, required: true },
    stockQuantity: { type: Number, required: true, default: 0 },
    isActive: { type: Boolean, default: true },
    deactivatedDueToStock: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true, optimisticConcurrency: true }
);

// Prevent duplicate variant combinations for active products
productVariantSchema.index(
  { productId: 1, colorId: 1, sizeId: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } }
);

export default mongoose.model<IProductVariant>('ProductVariant', productVariantSchema);