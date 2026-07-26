"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const roleSchema = new mongoose_1.default.Schema({
    roleName: {
        type: String,
        required: [true, 'Please enter a role name'],
        unique: true,
        trim: true,
    },
    roleAction: [{
            type: mongoose_1.default.Schema.Types.ObjectId,
            ref: 'Action',
            required: true,
        }],
    roleStatus: {
        type: Boolean,
        default: true,
    },
}, { timestamps: true });
exports.default = mongoose_1.default.model('Role', roleSchema);
//# sourceMappingURL=role.model.js.map