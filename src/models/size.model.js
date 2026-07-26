"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const sizeSchema = new mongoose_1.default.Schema({
    sizeName: {
        type: String,
        required: [true, "Size name is required"],
        unique: true,
        trim: true
    },
    displayOrder: {
        type: Number,
        default: 0
    },
    sizeStatus: {
        type: Boolean,
        default: true,
    }
}, { timestamps: true });
exports.default = mongoose_1.default.model('Size', sizeSchema);
//# sourceMappingURL=size.model.js.map