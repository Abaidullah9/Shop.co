"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const zod_1 = require("zod");
require("dotenv/config");
const envSchema = zod_1.z.object({
    PORT: zod_1.z.string().default("5000"),
    MONGO_URI: zod_1.z.string().regex(/^mongodb(?:\+srv)?:\/\//, "Must be a valid MongoDB URI"),
    JWT_SECRET: zod_1.z.string().min(1, "JWT_SECRET is required"),
    JWT_REFRESH_SECRET: zod_1.z.string().min(1, "JWT_REFRESH_SECRET is required"),
    STRIPE_SECRET_KEY: zod_1.z.string().min(1, "STRIPE_SECRET_KEY is required"),
    STRIPE_WEBHOOK_SECRET: zod_1.z.string().min(1, "STRIPE_WEBHOOK_SECRET is required"),
    CLOUDINARY_CLOUD_NAME: zod_1.z.string().min(1, "CLOUDINARY_CLOUD_NAME is required"),
    CLOUDINARY_API_KEY: zod_1.z.string().min(1, "CLOUDINARY_API_KEY is required"),
    CLOUDINARY_API_SECRET: zod_1.z.string().min(1, "CLOUDINARY_API_SECRET is required"),
    FRONTEND_URL: zod_1.z.string().url().default("http://localhost:5173"),
    NODE_ENV: zod_1.z.enum(["development", "production", "test"]).default("development"),
});
const _env = envSchema.safeParse(process.env);
if (!_env.success) {
    console.error("❌ Invalid environment variables:");
    console.error(_env.error.format());
    process.exit(1);
}
exports.env = _env.data;
//# sourceMappingURL=env.config.js.map