import { z } from "zod";
import "dotenv/config";

const isTest =
    process.env.NODE_ENV === "test" ||
    process.argv.some((arg) => arg.endsWith(".test.ts") || arg.endsWith(".test.js"));

if (isTest && !process.env.NODE_ENV) {
    process.env.NODE_ENV = "test";
}

const emptyToUndefined = (val: unknown) =>
    typeof val === "string" && val.trim() === "" ? undefined : val;

const envSchema = z.object({
    PORT: z.coerce.number().int().positive().default(5000),
    MONGO_URI: z
        .string()
        .regex(/^mongodb(?:\+srv)?:\/\//, "Must be a valid MongoDB URI")
        .default(isTest ? "mongodb://127.0.0.1:27017/shopco_test" : (undefined as unknown as string)),
    JWT_SECRET: z
        .string()
        .min(1, "JWT_SECRET is required")
        .default(isTest ? "test_jwt_secret_minimum_length_value" : (undefined as unknown as string)),
    JWT_REFRESH_SECRET: z
        .string()
        .min(1, "JWT_REFRESH_SECRET is required")
        .default(isTest ? "test_jwt_refresh_secret_minimum_length" : (undefined as unknown as string)),
    STRIPE_SECRET_KEY: z
        .string()
        .min(1, "STRIPE_SECRET_KEY is required")
        .default(isTest ? "sk_test_placeholder" : (undefined as unknown as string)),
    STRIPE_WEBHOOK_SECRET: z
        .string()
        .min(1, "STRIPE_WEBHOOK_SECRET is required")
        .default(isTest ? "whsec_test_placeholder" : (undefined as unknown as string)),
    CLOUDINARY_CLOUD_NAME: z
        .string()
        .min(1, "CLOUDINARY_CLOUD_NAME is required")
        .default(isTest ? "test_cloud" : (undefined as unknown as string)),
    CLOUDINARY_API_KEY: z
        .string()
        .min(1, "CLOUDINARY_API_KEY is required")
        .default(isTest ? "test_key" : (undefined as unknown as string)),
    CLOUDINARY_API_SECRET: z
        .string()
        .min(1, "CLOUDINARY_API_SECRET is required")
        .default(isTest ? "test_secret" : (undefined as unknown as string)),
    FRONTEND_URL: z.string().url().default("http://localhost:5173"),
    ALLOWED_ORIGINS: z.preprocess(emptyToUndefined, z.string().optional()),
    APP_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
    RENDER_EXTERNAL_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
    KEEP_ALIVE_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
    KEEP_ALIVE_CRON: z.string().default("*/14 * * * *"),
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    SMTP_HOST: z.preprocess(emptyToUndefined, z.string().optional()),
    SMTP_PORT: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
    SMTP_USER: z.preprocess(emptyToUndefined, z.string().optional()),
    SMTP_PASS: z.preprocess(emptyToUndefined, z.string().optional()),
    SMTP_FROM: z.string().default('"Shop.co" <no-reply@shop.co>'),
});

const _env = envSchema.safeParse(process.env);

if (!_env.success) {
    console.error("Invalid environment variables:", _env.error.flatten().fieldErrors);
    process.exit(1);
}

export const env = _env.data;
