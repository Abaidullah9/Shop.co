import { Request, Response, NextFunction } from "express";
import { ZodTypeAny } from "zod";
export declare const validateResource: (schema: ZodTypeAny) => (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
//# sourceMappingURL=validateResource.d.ts.map