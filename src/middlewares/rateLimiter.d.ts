declare const passThrough: (req: any, res: any, next: any) => any;
export declare const loginLimiter: typeof passThrough | import("express-rate-limit").RateLimitRequestHandler;
export declare const forgotPasswordLimiter: typeof passThrough | import("express-rate-limit").RateLimitRequestHandler;
export declare const refreshTokenLimiter: typeof passThrough | import("express-rate-limit").RateLimitRequestHandler;
export declare const generalApiLimiter: typeof passThrough | import("express-rate-limit").RateLimitRequestHandler;
export {};
//# sourceMappingURL=rateLimiter.d.ts.map