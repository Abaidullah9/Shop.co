import { Request, Response, NextFunction } from "express";
import { ZodTypeAny, ZodError } from "zod";
import { StatusCode } from "../utils/helper/constants/enum";

export const validateResource = (schema: ZodTypeAny) => {
    return (req: Request, res: Response, next: NextFunction) => {
        try {
            const parsed = schema.parse({
                body: req.body,
                query: req.query,
                params: req.params,
            }) as {
                body?: Record<string, unknown>;
                params?: Record<string, string>;
            };

            // Apply stripped/transformed Zod output to prevent mass assignment
            if (parsed && typeof parsed === "object") {
                if (parsed.body !== undefined) {
                    req.body = parsed.body;
                }
                if (parsed.params !== undefined) {
                    req.params = parsed.params;
                }
            }

            next();
        } catch (err: unknown) {
            if (err instanceof ZodError) {
                const errorMessages =
                    err.issues?.map((e) => `${e.path?.join(".") || "unknown"}: ${e.message}`).join(", ") ||
                    "Validation Error";
                return res.status(StatusCode.BAD_REQUEST).json({
                    success: false,
                    message: `Validation Error: ${errorMessages}`,
                    errors: err.issues,
                    data: null,
                });
            }
            next(err);
        }
    };
};
