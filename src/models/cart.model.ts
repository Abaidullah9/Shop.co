import mongoose from "mongoose";

export interface ICart extends mongoose.Document {
    userId?: mongoose.Types.ObjectId | null;
    uuid?: string | null;
    products: {
        productId: mongoose.Types.ObjectId;
        productVariantStockId: mongoose.Types.ObjectId;
        productName: string;
        productImage: string;
        colorName: string;
        sizeName: string;
        variantPrice: number;
        quantityOrderedByUser: number;
        subtotal: number;
    }[];
    createdAt: Date;
    updatedAt: Date;
    expireAt?: Date;
}

const cartSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
        uuid: { type: String, default: null },
        expireAt: { type: Date, index: { expireAfterSeconds: 0 } },
        products: [
            {
                productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
                productVariantStockId: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "ProductVariant",
                    required: true,
                },
                productName: { type: String, required: true },
                productImage: { type: String, required: true },
                colorName: { type: String, required: true },
                sizeName: { type: String, required: true },
                variantPrice: { type: Number, required: true },
                quantityOrderedByUser: { type: Number, required: true },
                subtotal: { type: Number, required: true },
            },
        ],
    },
    { timestamps: true }
);

cartSchema.index(
    { userId: 1 },
    { unique: true, partialFilterExpression: { userId: { $type: "objectId" } } }
);
cartSchema.index(
    { uuid: 1 },
    { unique: true, partialFilterExpression: { uuid: { $type: "string" } } }
);

export default mongoose.model<ICart>("Cart", cartSchema);
