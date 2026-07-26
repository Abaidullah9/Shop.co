"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateResource = void 0;
const zod_1 = require("zod");
const enum_1 = require("../utils/helper/constants/enum");
const validateResource = (schema) => {
    return (req, res, next) => {
        try {
            schema.parse({
                body: req.body,
                query: req.query,
                params: req.params,
            });
            next();
        }
        catch (err) {
            if (err instanceof zod_1.ZodError) {
                const errorMessages = err.issues?.map(e => `${e.path?.join('.') || 'unknown'}: ${e.message}`).join(", ") || "Validation Error";
                return res.status(enum_1.StatusCode.BAD_REQUEST).json({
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
exports.validateResource = validateResource;
//# sourceMappingURL=validateResource.js.map