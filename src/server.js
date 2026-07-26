"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
require("./config/env.config"); // Validate ENV on boot
require("dotenv/config");
const db_1 = __importDefault(require("./config/db"));
const express_1 = __importDefault(require("express"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const enum_1 = require("./utils/helper/constants/enum");
const routes_1 = __importDefault(require("./routes"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const express_mongo_sanitize_1 = __importDefault(require("express-mongo-sanitize"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const morgan_1 = __importDefault(require("morgan"));
const child_process_1 = require("child_process");
const app = (0, express_1.default)();
exports.app = app;
// Security and Rate Limiting
const limiter = (0, express_rate_limit_1.default)({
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
    if (req.body)
        req.body = express_mongo_sanitize_1.default.sanitize(req.body, { replaceWith: '_' });
    if (req.params)
        req.params = express_mongo_sanitize_1.default.sanitize(req.params, { replaceWith: '_' });
    if (req.query)
        express_mongo_sanitize_1.default.sanitize(req.query, { replaceWith: '_' }); // Sanitize in-place without re-assigning req.query
    next();
});
// Logger
app.use((0, morgan_1.default)("dev"));
const allowedOrigins = [
    process.env.FRONTEND_URL || 'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:5173',
    'http://localhost:3000'
];
app.use((0, cors_1.default)({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        }
        else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true
}));
app.use((0, helmet_1.default)({
    contentSecurityPolicy: false, // Disable for now to avoid breaking React frontend if serving from same origin
    crossOriginEmbedderPolicy: false,
}));
app.use(express_1.default.json({
    verify: (req, res, buf) => {
        req.rawBody = buf;
    }
}));
app.use(express_1.default.urlencoded({ extended: true }));
app.use((0, cookie_parser_1.default)());
app.use(express_1.default.static("public"));
app.get("/health", (req, res) => {
    res.status(enum_1.StatusCode.OK).json({
        status: "ok",
        uptime: process.uptime(),
        timestamp: new Date().toISOString()
    });
});
app.get("/api/seed", (req, res) => {
    (0, child_process_1.exec)("npx tsx seed-mens-clothing.ts", (error, stdout, stderr) => {
        if (error) {
            res.status(500).json({ success: false, error: error.message, stderr });
            return;
        }
        res.status(200).json({ success: true, message: "Database seeded successfully!", stdout });
    });
});
app.use("/api", routes_1.default);
app.use((req, res, next) => {
    res.status(enum_1.StatusCode.NOT_FOUND).json({
        success: false,
        message: `Route ${req.originalUrl} not found`,
        data: null
    });
});
app.use((err, req, res, next) => {
    console.error("Global Error:", err);
    const statusCode = err.statusCode || enum_1.StatusCode.INTERNAL_SERVER_ERROR;
    res.status(statusCode).json({
        success: false,
        message: err.message || "Internal Server Error",
        data: null
    });
});
const PORT = process.env.PORT || 5000;
const abandonedCheckoutCron_1 = require("./utils/cron/abandonedCheckoutCron");
const startServer = async () => {
    await (0, db_1.default)();
    (0, abandonedCheckoutCron_1.startAbandonedCheckoutCron)();
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
};
if (process.env.NODE_ENV !== 'test') {
    startServer();
}
//# sourceMappingURL=server.js.map