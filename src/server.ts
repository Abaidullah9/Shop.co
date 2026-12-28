import { env } from "./config/env.config"; // Validate ENV on boot
import connectDB, { disconnectDB } from "./config/db";
import express, { NextFunction, Request, Response } from "express";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import cors from "cors";
import helmet from "helmet";
import hpp from "hpp";
import mongoSanitize from "express-mongo-sanitize";
import morgan from "morgan";
import multer from "multer";
import type { Server } from "http";
import type { ScheduledTask } from "node-cron";
import { StatusCode } from "./utils/helper/constants/enum";
import routes from "./routes";
import { generalApiLimiter } from "./middlewares/rateLimiter";
import { startAbandonedCheckoutCron } from "./utils/cron/abandonedCheckoutCron";
import { startKeepAliveCron } from "./utils/cron/keepAliveCron";
import { AppError } from "./utils/helper/AppError";
import logger from "./utils/helper/logger";

const app = express();

// Trust the reverse proxy (Railway, Render, Heroku, etc.)
// Required for secure cookies and correct IP detection behind a load balancer
app.set("trust proxy", 1);

// 1. Security headers
app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'"],
                styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
                fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
                imgSrc: ["'self'", "data:", "blob:", "https:"],
                connectSrc: ["'self'"],
                objectSrc: ["'none'"],
                frameAncestors: ["'none'"],
                baseUri: ["'self'"],
            },
        },
        crossOriginEmbedderPolicy: false,
    })
);

// 2. Strict CORS allowlist (never allow wildcard subdomains with credentials: true)
const buildAllowedOrigins = (): Set<string> => {
    const origins = new Set<string>([
        env.FRONTEND_URL,
        "https://shop-co-rust-phi.vercel.app",
    ]);

    if (env.ALLOWED_ORIGINS) {
        for (const origin of env.ALLOWED_ORIGINS.split(",")) {
            const trimmed = origin.trim();
            if (trimmed) origins.add(trimmed);
        }
    }

    if (env.NODE_ENV !== "production") {
        origins.add("http://localhost:5173");
        origins.add("http://localhost:5174");
        origins.add("http://localhost:3000");
    }

    return origins;
};

const allowedOrigins = buildAllowedOrigins();

const VERCEL_PROJECT_PREVIEW_ORIGIN =
    /^https:\/\/shop(?:-[a-z0-9]+)*-abaidullah9s-projects\.vercel\.app$/;

const isAllowedOrigin = (origin: string): boolean =>
    allowedOrigins.has(origin) || VERCEL_PROJECT_PREVIEW_ORIGIN.test(origin);

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin || isAllowedOrigin(origin)) {
                callback(null, true);
            } else {
                logger.warn(`Blocked CORS request from origin: ${origin}`);
                callback(new AppError("Not allowed by CORS", StatusCode.FORBIDDEN));
            }
        },
        credentials: true,
    })
);

// 3. HTTP request logging
if (env.NODE_ENV !== "test") {
    app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));
}

// 4. Body & cookie parsing (must run BEFORE sanitization)
app.use(
    express.json({
        limit: "1mb",
        verify: (req: Request, _res, buf) => {
            req.rawBody = buf;
        },
    })
);
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());

// 5. NoSQL injection sanitization (runs AFTER body parsing; mutates req.query in-place for Express 5)
app.use((req: Request, _res: Response, next: NextFunction) => {
    if (req.body && typeof req.body === "object") {
        req.body = mongoSanitize.sanitize(req.body, { replaceWith: "_" });
    }
    if (req.query && typeof req.query === "object") {
        mongoSanitize.sanitize(req.query as Record<string, unknown>, { replaceWith: "_" });
    }
    next();
});

// 6. HTTP Parameter Pollution protection
app.use(
    hpp({
        whitelist: ["categoryId", "brandId", "colorId", "sizeId", "sort"],
    })
);

app.use(express.static("public"));

// Root probe endpoint (handles Render GET/HEAD / health probes)
app.get("/", (_req: Request, res: Response) => {
    res.status(StatusCode.OK).json({
        status: "ok",
        service: "Shop.co API",
        health: "/health",
    });
});

// Health check endpoint (includes DB readiness)
app.get("/health", (_req: Request, res: Response) => {
    const dbStateMap: Record<number, string> = {
        0: "disconnected",
        1: "connected",
        2: "connecting",
        3: "disconnecting",
    };
    const dbReadyState = mongoose.connection.readyState;
    const isHealthy = dbReadyState === 1 || env.NODE_ENV === "test";

    res.status(isHealthy ? StatusCode.OK : StatusCode.SERVICE_UNAVAILABLE).json({
        status: isHealthy ? "ok" : "degraded",
        database: dbStateMap[dbReadyState] ?? "unknown",
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
    });
});

/**
 * CSRF defense for cookie-authenticated cross-site deployment
 * (Vercel frontend + Render API use SameSite=None cookies).
 * Mutating requests carrying an Origin must come from the allowlist.
 * Requests without an Origin (Stripe webhook, curl, mobile) are not
 * browser CSRF vectors and are allowed through.
 */
const csrfOriginGuard = (req: Request, res: Response, next: NextFunction) => {
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
    const origin = req.headers.origin;
    if (!origin || isAllowedOrigin(origin)) return next();
    logger.warn(`Blocked cross-site mutating request from origin: ${origin}`);
    return res.status(StatusCode.FORBIDDEN).json({
        success: false,
        message: "Request origin not allowed.",
        data: null,
    });
};

app.use(csrfOriginGuard);

// API routes with unified rate limiting
app.use("/api", generalApiLimiter, routes);

// 404 handler
app.use((req: Request, res: Response) => {
    res.status(StatusCode.NOT_FOUND).json({
        success: false,
        message: `Route ${req.originalUrl} not found`,
        data: null,
    });
});

interface ExtendedError extends Error {
    statusCode?: number;
    isOperational?: boolean;
    code?: number | string;
    path?: string;
    value?: unknown;
    keyValue?: Record<string, unknown>;
    errors?: Record<string, { message: string }>;
}

// Global error handler
app.use((err: ExtendedError, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
        return next(err);
    }

    let statusCode = err.statusCode || StatusCode.INTERNAL_SERVER_ERROR;
    let message = err.message || "Internal Server Error";
    let isOperational = Boolean(err.isOperational);

    if (err.name === "CastError") {
        statusCode = StatusCode.BAD_REQUEST;
        message = `Invalid ${err.path || "identifier"} format.`;
        isOperational = true;
    } else if (err.name === "ValidationError" && err.errors) {
        statusCode = StatusCode.BAD_REQUEST;
        message = Object.values(err.errors)
            .map((e) => e.message)
            .join(", ");
        isOperational = true;
    } else if (err.code === 11000) {
        statusCode = StatusCode.CONFLICT;
        const field = err.keyValue ? Object.keys(err.keyValue).join(", ") : "field";
        message = `Duplicate value for ${field}.`;
        isOperational = true;
    } else if (err instanceof multer.MulterError) {
        statusCode = StatusCode.BAD_REQUEST;
        message = err.message;
        isOperational = true;
    } else if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
        statusCode = StatusCode.UNAUTHORIZED;
        message = "Invalid or expired token. Please log in again.";
        isOperational = true;
    }

    if (statusCode >= 500) {
        logger.error("Unhandled server error:", err);
        if (env.NODE_ENV === "production" && !isOperational) {
            message = "Internal Server Error";
        }
    } else {
        logger.warn(`${statusCode} - ${message}`);
    }

    res.status(statusCode).json({
        success: false,
        message,
        data: null,
    });
});

let server: Server | null = null;
let cronTask: ScheduledTask | null = null;
let keepAliveTask: ScheduledTask | null = null;

const gracefulShutdown = async (signal: string) => {
    logger.info(`${signal} received. Starting graceful shutdown...`);

    if (cronTask) {
        cronTask.stop();
        cronTask = null;
    }

    if (keepAliveTask) {
        keepAliveTask.stop();
        keepAliveTask = null;
    }

    if (server) {
        await new Promise<void>((resolve) => {
            server!.close(() => {
                logger.info("HTTP server closed");
                resolve();
            });
        });
    }

    await disconnectDB();
    process.exit(0);
};

const startServer = async () => {
    await connectDB();
    cronTask = startAbandonedCheckoutCron();
    keepAliveTask = startKeepAliveCron();

    server = app.listen(env.PORT, () => {
        logger.info(`Server running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
    });
};

if (env.NODE_ENV !== "test") {
    process.on("SIGTERM", () => {
        void gracefulShutdown("SIGTERM");
    });
    process.on("SIGINT", () => {
        void gracefulShutdown("SIGINT");
    });
    process.on("unhandledRejection", (reason) => {
        logger.error("Unhandled Promise Rejection:", reason);
    });
    process.on("uncaughtException", (error) => {
        logger.error("Uncaught Exception:", error);
        void gracefulShutdown("uncaughtException");
    });

    startServer().catch((err) => {
        logger.error("Fatal error during server startup:", err);
        process.exit(1);
    });
}

export { app, allowedOrigins, isAllowedOrigin };
