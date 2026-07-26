"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const messages_1 = require("../utils/helper/constants/messages");
const categorySchema = new mongoose_1.default.Schema({
    categoryName: { type: String, required: [true, messages_1.MESSAGES.CATEGORY_NAME_IS_REQUIRED], unique: true },
    parentCategoryId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: 'Category', default: null },
    categoryImage: { type: String, required: [true, messages_1.MESSAGES.CATEGORY_IMAGE_IS_REQUIRED] },
    categoryDescription: { type: String },
    isActive: { type: Boolean, default: true },
}, { timestamps: true });
exports.default = mongoose_1.default.model('Category', categorySchema);
//# sourceMappingURL=category.model.js.map