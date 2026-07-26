"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const messages_1 = require("../utils/helper/constants/messages");
const brandSchema = new mongoose_1.default.Schema({
    brandName: { type: String, required: [true, messages_1.MESSAGES.BRAND_NAME_IS_REQUIRED], unique: true },
    brandDescription: { type: String },
    brandImage: { type: String },
    isActive: { type: Boolean, default: true },
}, { timestamps: true });
exports.default = mongoose_1.default.model('Brand', brandSchema);
//# sourceMappingURL=brand.model.js.map