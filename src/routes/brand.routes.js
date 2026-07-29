"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const brand_controller_1 = __importDefault(require("../controllers/brand.controller"));
const validateResource_1 = require("../middlewares/validateResource");
const schemas_1 = require("../../shared/src/schemas");
const router = (0, express_1.Router)();
router.post("/", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.createBrandSchema), brand_controller_1.default.addBrand);
router.get("/", auth_middleware_1.attachUser, brand_controller_1.default.getAllBrand);
router.get("/:_id", auth_middleware_1.attachUser, brand_controller_1.default.getBrandById);
router.put("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.updateBrandSchema), brand_controller_1.default.updateBrand);
router.delete("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, brand_controller_1.default.deleteBrand);
exports.default = router;
//# sourceMappingURL=brand.routes.js.map