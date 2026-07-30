import "./config/env.config"; // Validate ENV on boot
import "dotenv/config";
import connectDB from "./config/db";
import express, { NextFunction, Request, Response } from "express";
import cookieParser from "cookie-parser";
import { StatusCode } from "./utils/helper/constants/enum";
import routes from "./routes";
import cors from "cors";
import helmet from "helmet";
import mongoSanitize from "express-mongo-sanitize";
import rateLimit from "express-rate-limit";
import morgan from "morgan";
import { exec } from "child_process";

const app = express();

// Trust the reverse proxy (Railway, Render, Heroku, etc.)
// Required for secure cookies and correct IP detection behind a load balancer
app.set('trust proxy', 1);

// Security and Rate Limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 500, // limit each IP to 500 requests per windowMs
    message: 'Too many requests from this IP, please try again after 15 minutes',
    standardHeaders: true,
    legacyHeaders: false,
});

// Disable rate limiter during development to allow testing without being blocked
if (process.env.NODE_ENV !== 'development') {
    app.use(limiter);
}

// Data sanitization against NoSQL query injection
// Custom wrapper to avoid Express 5 crash (Cannot set property query of #<IncomingMessage> which has only a getter)
app.use((req, res, next) => {
    if (req.body) req.body = mongoSanitize.sanitize(req.body, { replaceWith: '_' });
    if (req.params) req.params = mongoSanitize.sanitize(req.params, { replaceWith: '_' });
    if (req.query) mongoSanitize.sanitize(req.query, { replaceWith: '_' }); // Sanitize in-place without re-assigning req.query
    next();
});

// Logger
app.use(morgan("dev"));

const allowedOrigins = [
    process.env.FRONTEND_URL || 'http://localhost:5173',
    'https://shop-co-rust-phi.vercel.app', // production frontend — always allowed
    'http://localhost:5174',
    'http://localhost:5173',
    'http://localhost:3000'
];
app.use(cors({ 
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
            callback(null, true);
        } else {
            console.warn(`Blocked CORS request from origin: ${origin}`);
            callback(new Error('Not allowed by CORS'));
        }
    }, 
    credentials: true 
}));

app.use(helmet({
    contentSecurityPolicy: false, // Disable for now to avoid breaking React frontend if serving from same origin
    crossOriginEmbedderPolicy: false,
}));

app.use(express.json({
    verify: (req: Request & { rawBody?: Buffer }, res, buf) => {
        req.rawBody = buf;
    }
}));
app.use(express.urlencoded({ extended: true }));

app.use(cookieParser());
app.use(express.static("public"));

app.get("/health", (req: Request, res: Response) => {
    res.status(StatusCode.OK).json({
        status: "ok",
        uptime: process.uptime(),
        timestamp: new Date().toISOString()
    });
});

app.get("/api/seed", (req: Request, res: Response) => {
    exec("npx tsx seed-mens-clothing.ts", (error, stdout, stderr) => {
        if (error) {
            res.status(500).json({ success: false, error: error.message, stderr });
            return;
        }
        res.status(200).json({ success: true, message: "Database seeded successfully!", stdout });
    });
});

app.use("/api", routes);

app.use((req: Request, res: Response, next: NextFunction) => {
    res.status(StatusCode.NOT_FOUND).json({
        success: false,
        message: `Route ${req.originalUrl} not found`,
        data: null
    });
});

app.use((err: Error & { statusCode?: number }, req: Request, res: Response, next: NextFunction) => {
    console.error("Global Error:", err);
    const statusCode = err.statusCode || StatusCode.INTERNAL_SERVER_ERROR;
    res.status(statusCode).json({
        success: false,
        message: err.message || "Internal Server Error",
        data: null
    });
});

const PORT = process.env.PORT || 5000;

import { startAbandonedCheckoutCron } from "./utils/cron/abandonedCheckoutCron";

const startServer = async () => {
    await connectDB();
    startAbandonedCheckoutCron();

    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
};

if (process.env.NODE_ENV !== 'test') {
    startServer();
}

export { app };
