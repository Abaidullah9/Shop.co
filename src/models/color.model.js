"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const messages_1 = require("../utils/helper/constants/messages");
const colorSchema = new mongoose_1.default.Schema({
    productColorName: { type: String, required: [true, messages_1.MESSAGES.COLOR_NAME_IS_REQUIRED] },
    hexCode: { type: String, required: [true, messages_1.MESSAGES.HEX_CODE_IS_REQUIRED] },
}, { timestamps: true });
exports.default = mongoose_1.default.model('Color', colorSchema);
//# sourceMappingURL=color.model.js.map