import mongoose from "mongoose";
import { MESSAGES } from "../utils/helper/constants/messages";

export interface IBrand extends mongoose.Document {
  brandName: string;
  brandDescription?: string;
  brandImage?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const brandSchema = new mongoose.Schema(
  {
    brandName: { type: String, required: [true, MESSAGES.BRAND_NAME_IS_REQUIRED], unique: true },
    brandDescription: { type: String },
    brandImage: { type: String },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model<IBrand>('Brand', brandSchema);
