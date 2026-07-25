import mongoose from "mongoose";
import { MESSAGES } from "../utils/helper/constants/messages";

export interface ICategory extends mongoose.Document {
  categoryName: string;
  parentCategoryId?: mongoose.Types.ObjectId | null;
  categoryImage: string;
  categoryDescription?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new mongoose.Schema(
  {
    categoryName: { type: String, required: [true, MESSAGES.CATEGORY_NAME_IS_REQUIRED], unique: true },
    parentCategoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    categoryImage: { type: String, required: [true, MESSAGES.CATEGORY_IMAGE_IS_REQUIRED] },
    categoryDescription: { type: String },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model<ICategory>('Category', categorySchema);
