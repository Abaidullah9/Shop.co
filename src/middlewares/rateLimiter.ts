import rateLimit from "express-rate-limit";

const isDev = process.env.NODE_ENV !== "production";
const passThrough = (req: any, res: any, next: any) => next();


// Rate limiter for Login attempts
export const loginLimiter = isDev ? passThrough : rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 50, // Limit each IP to 50 requests per windowMs
    message: { error: "Too many login attempts from this IP, please try again after 15 minutes." },
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

// Rate limiter for Forgot Password attempts
export const forgotPasswordLimiter = isDev ? passThrough : rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 3, // Limit each IP to 3 forgot password requests per windowMs
    message: { error: "Too many password reset requests from this IP, please try again after 15 minutes." },
    standardHeaders: true,
    legacyHeaders: false,
});

// Rate limiter for Refresh Token requests
export const refreshTokenLimiter = isDev ? passThrough : rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 10, // Limit each IP to 10 requests per windowMs
    message: { error: "Too many refresh token requests, please try again later." },
    standardHeaders: true,
    legacyHeaders: false,
});

// General rate limiter for APIs like order creation and cart
export const generalApiLimiter = isDev ? passThrough : rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 500, // Limit each IP to 500 requests per windowMs
    message: { error: "Too many requests from this IP, please try again after 15 minutes." },
    standardHeaders: true,
    legacyHeaders: false,
});
