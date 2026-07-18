import "dotenv/config";
import connectDB from "../src/config/db";
import express, { NextFunction, Request, Response } from "express";
import cookieParser from "cookie-parser";
import { StatusCode } from "./utils/helper/constants/enum";
import routes from "../src/routes";
import cors from "cors";

const app = express();

const allowedOrigin = process.env.FRONTEND_URL || 'http://localhost:3000';
app.use(cors({ origin: allowedOrigin, credentials: true }));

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

app.use("/api", routes);

app.use((err: Error & { statusCode?: number }, req: Request, res: Response, next: NextFunction) => {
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
