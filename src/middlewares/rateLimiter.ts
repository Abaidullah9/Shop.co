import { Request, Response, NextFunction, RequestHandler } from "express";
import rateLimit from "express-rate-limit";

const isProd = process.env.NODE_ENV === "production";
const passThrough: RequestHandler = (_req: Request, _res: Response, next: NextFunction) => next();

const rateLimitBody = (message: string) => ({
    success: false,
    message,
    data: null,
});

export const loginLimiter: RequestHandler = !isProd
    ? passThrough
    : rateLimit({
          windowMs: 15 * 60 * 1000,
          max: 20,
          message: rateLimitBody("Too many login attempts from this IP, please try again after 15 minutes."),
          standardHeaders: true,
          legacyHeaders: false,
      });

export const forgotPasswordLimiter: RequestHandler = !isProd
    ? passThrough
    : rateLimit({
          windowMs: 15 * 60 * 1000,
          max: 5,
          message: rateLimitBody("Too many password reset requests from this IP, please try again after 15 minutes."),
          standardHeaders: true,
          legacyHeaders: false,
      });

export const refreshTokenLimiter: RequestHandler = !isProd
    ? passThrough
    : rateLimit({
          windowMs: 60 * 1000,
          max: 15,
          message: rateLimitBody("Too many refresh token requests, please try again later."),
          standardHeaders: true,
          legacyHeaders: false,
      });

export const generalApiLimiter: RequestHandler = !isProd
    ? passThrough
    : rateLimit({
          windowMs: 15 * 60 * 1000,
          max: 500,
          message: rateLimitBody("Too many requests from this IP, please try again after 15 minutes."),
          standardHeaders: true,
          legacyHeaders: false,
      });
