"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const connectDB = async () => {
    try {
        // Disabling retryWrites ensures compatibility with some older MongoDB deployments 
        // and specific transaction setups where retryable writes are not supported.
        const connection = await mongoose_1.default.connect(process.env.MONGO_URI, { retryWrites: false });
        console.log(`MongoDB Connected: ${connection.connection.host}`);
    }
    catch (error) {
        console.error("Error connecting to MongoDB:", error);
        process.exit(1);
    }
};
exports.default = connectDB;
//# sourceMappingURL=db.js.map