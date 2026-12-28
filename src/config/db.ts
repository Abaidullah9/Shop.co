import mongoose from "mongoose";
import { env } from "./env.config";
import logger from "../utils/helper/logger";

const connectDB = async (): Promise<void> => {
    try {
        const connection = await mongoose.connect(env.MONGO_URI.trim(), {
            serverSelectionTimeoutMS: 5000,
        });
        logger.info(`MongoDB connected: ${connection.connection.host}`);

        mongoose.connection.on("error", (err) => {
            logger.error("MongoDB connection error:", err);
        });

        mongoose.connection.on("disconnected", () => {
            logger.warn("MongoDB disconnected");
        });
    } catch (error) {
        logger.error("Error connecting to MongoDB:", error);
        process.exit(1);
    }
};

export const disconnectDB = async (): Promise<void> => {
    if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.close();
        logger.info("MongoDB connection closed gracefully");
    }
};

export default connectDB;
