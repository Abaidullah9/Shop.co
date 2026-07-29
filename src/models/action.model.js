"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const actionSchema = new mongoose_1.default.Schema({
    actionName: {
        type: String,
        required: [true, "Action name is required"],
        unique: true,
        trim: true
    },
    actionDescription: {
        type: String,
        required: [true, "Action description is required"],
        trim: true
    }
}, { timestamps: true });
exports.default = mongoose_1.default.model('Action', actionSchema);
//# sourceMappingURL=action.model.js.map