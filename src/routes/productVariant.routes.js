"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const productVariant_controller_1 = __importDefault(require("../controllers/productVariant.controller"));
const validateResource_1 = require("../middlewares/validateResource");
const schemas_1 = require("../../shared/src/schemas");
const router = (0, express_1.Router)();
router.post("/", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.createVariantSchema), productVariant_controller_1.default.addProductVariant);
router.get("/", auth_middleware_1.attachUser, productVariant_controller_1.default.getAllProductVariant);
router.get("/:_id", auth_middleware_1.attachUser, productVariant_controller_1.default.getProductVariantById);
router.put("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.updateVariantSchema), productVariant_controller_1.default.updateProductVariant);
router.delete("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, productVariant_controller_1.default.deleteProductVariant);
router.patch("/:_id/status", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.updateStatusSchema), productVariant_controller_1.default.updateStatus);
exports.default = router;
//# sourceMappingURL=productVariant.routes.js.map