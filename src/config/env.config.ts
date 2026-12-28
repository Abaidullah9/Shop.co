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
        .min(isTest ? 1 : 32, "JWT_SECRET must be at least 32 characters in production")
        .default(isTest ? "test_jwt_secret_minimum_length_value" : (undefined as unknown as string)),
    JWT_REFRESH_SECRET: z
        .string()
        .min(isTest ? 1 : 32, "JWT_REFRESH_SECRET must be at least 32 characters in production")
        .default(isTest ? "test_jwt_refresh_secret_minimum_length" : (undefined as unknown as string)),
    // Optional integrations: the API must still boot (browse/COD orders) when
    // Stripe/Cloudinary are not configured. Endpoints needing them return 503.
    STRIPE_SECRET_KEY: z.preprocess(
        emptyToUndefined,
        z.string().min(1).optional()
    ),
    STRIPE_WEBHOOK_SECRET: z.preprocess(
        emptyToUndefined,
        z.string().min(1).optional()
    ),
    CLOUDINARY_CLOUD_NAME: z.preprocess(
        emptyToUndefined,
        z.string().min(1).optional()
    ),
    CLOUDINARY_API_KEY: z.preprocess(
        emptyToUndefined,
        z.string().min(1).optional()
    ),
    CLOUDINARY_API_SECRET: z.preprocess(
        emptyToUndefined,
        z.string().min(1).optional()
    ),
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

const envSchemaWithSecretsGuard = envSchema.superRefine((data, ctx) => {
    if (!isTest && /replace_with|placeholder|changeme/i.test(data.JWT_SECRET + data.JWT_REFRESH_SECRET)) {
        ctx.addIssue({
            code: "custom",
            path: ["JWT_SECRET"],
            message: "JWT secrets still contain placeholder values — generate real secrets (openssl rand -hex 32)",
        });
    }
    if (data.JWT_SECRET === data.JWT_REFRESH_SECRET) {
        ctx.addIssue({
            code: "custom",
            path: ["JWT_REFRESH_SECRET"],
            message: "JWT_REFRESH_SECRET must differ from JWT_SECRET",
        });
    }
});

const _env = envSchemaWithSecretsGuard.safeParse(process.env);

if (!_env.success) {
    console.error("Invalid environment variables:", _env.error.flatten().fieldErrors);
    process.exit(1);
}

export const env = _env.data;
