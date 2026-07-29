"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const shippingAddressSchema = new mongoose_1.default.Schema({
    userId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    phone: {
        type: String,
        required: [true, "Phone is required"],
        trim: true
    },
    street: {
        type: String,
        required: [true, "Street is required"],
        trim: true
    },
    city: {
        type: String,
        required: [true, "City is required"],
        trim: true
    },
    state: {
        type: String,
        required: [true, "State is required"],
        trim: true
    },
    country: {
        type: String,
        required: [true, "Country is required"],
        trim: true
    },
    zipcode: {
        type: String,
        required: [true, "Zipcode is required"],
        trim: true
    },
    isDefault: {
        type: Boolean,
        default: false,
    }
}, { timestamps: true });
exports.default = mongoose_1.default.model('ShippingAddress', shippingAddressSchema);
//# sourceMappingURL=shippingAddress.model.js.map