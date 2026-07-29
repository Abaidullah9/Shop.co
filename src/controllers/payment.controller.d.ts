import { Request, Response } from "express";
declare const webhook: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
declare const _default: {
    addPayment: (req: Request, res: Response, next: import("express").NextFunction) => void;
    getAllPayment: (req: Request, res: Response, next: import("express").NextFunction) => void;
    getPaymentById: (req: Request, res: Response, next: import("express").NextFunction) => void;
    updatePayment: (req: Request, res: Response, next: import("express").NextFunction) => void;
    deletePayment: (req: Request, res: Response, next: import("express").NextFunction) => void;
    updateStatus: (req: Request, res: Response, next: import("express").NextFunction) => void;
    createCheckoutSession: (req: Request, res: Response, next: import("express").NextFunction) => void;
    verifyCheckoutSession: (req: Request, res: Response, next: import("express").NextFunction) => void;
    webhook: typeof webhook;
};
export default _default;
//# sourceMappingURL=payment.controller.d.ts.map