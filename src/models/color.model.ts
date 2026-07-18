import mongoose from "mongoose";    
import { MESSAGES } from "../utils/helper/constants/messages";
export interface IColor extends mongoose.Document {
  productColorName: string;
  hexCode: string;
  createdAt: Date;
  updatedAt: Date;
}

const colorSchema = new mongoose.Schema(
  {
    productColorName: { type: String, required: [true, MESSAGES.COLOR_NAME_IS_REQUIRED] },
    hexCode: { type: String, required: [true, MESSAGES.HEX_CODE_IS_REQUIRED] },
  },
  { timestamps: true }
);
export default mongoose.model<IColor>('Color', colorSchema);