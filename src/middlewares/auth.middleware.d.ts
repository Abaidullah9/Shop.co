import { Request, Response, NextFunction } from "express";
declare global {
    namespace Express {
        interface Request {
            user?: import("../models/user.model").IUser;
        }
    }
}
export declare const isAuthenticated: (req: Request, res: Response, next: NextFunction) => void;
export declare const attachUser: (req: Request, res: Response, next: NextFunction) => void;
export declare const isAuthorized: (requiredActionName: string) => (req: Request, res: Response, next: NextFunction) => void;
export declare const isAdmin: (req: Request, res: Response, next: NextFunction) => void;
//# sourceMappingURL=auth.middleware.d.ts.map