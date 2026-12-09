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

const shippingAddressSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        phone: {
            type: String,
            required: [true, "Phone is required"],
            trim: true,
        },
        street: {
            type: String,
            required: [true, "Street is required"],
            trim: true,
        },
        city: {
            type: String,
            required: [true, "City is required"],
            trim: true,
        },
        state: {
            type: String,
            required: [true, "State is required"],
            trim: true,
        },
        country: {
            type: String,
            required: [true, "Country is required"],
            trim: true,
        },
        zipcode: {
            type: String,
            required: [true, "Zipcode is required"],
            trim: true,
        },
        isDefault: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true }
);

export default mongoose.model<IShippingAddress>("ShippingAddress", shippingAddressSchema);
