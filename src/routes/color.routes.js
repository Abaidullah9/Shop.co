"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const color_controller_1 = __importDefault(require("../controllers/color.controller"));
const validateResource_1 = require("../middlewares/validateResource");
const schemas_1 = require("../../shared/src/schemas");
const router = (0, express_1.Router)();
router.post("/", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.createColorSchema), color_controller_1.default.addColor);
router.get("/", color_controller_1.default.getAllColor);
router.get("/:_id", color_controller_1.default.getColorById);
router.put("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.updateColorSchema), color_controller_1.default.updateColor);
router.delete("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, color_controller_1.default.deleteColor);
exports.default = router;
//# sourceMappingURL=color.routes.js.map