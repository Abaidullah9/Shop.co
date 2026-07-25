import { Request, Response, NextFunction } from "express";
import { ZodTypeAny, ZodError } from "zod";
import { StatusCode } from "../utils/helper/constants/enum";

export const validateResource = (schema: ZodTypeAny) => {
    return (req: Request, res: Response, next: NextFunction) => {
        try {
            schema.parse({
                body: req.body,
                query: req.query,
                params: req.params,
            });
            next();
        } catch (err: any) {
            if (err instanceof ZodError) {
                const errorMessages = err.issues?.map(e => `${e.path?.join('.') || 'unknown'}: ${e.message}`).join(", ") || "Validation Error";
                return res.status(StatusCode.BAD_REQUEST).json({
                    success: false,
                    message: `Validation Error: ${errorMessages}`,
                    errors: err.issues,
                    data: null
                });
            }
            next(err);
        }
    };
};
