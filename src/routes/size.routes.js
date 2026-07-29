"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const size_controller_1 = __importDefault(require("../controllers/size.controller"));
const validateResource_1 = require("../middlewares/validateResource");
const schemas_1 = require("../../shared/src/schemas");
const router = (0, express_1.Router)();
router.post("/", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.createSizeSchema), size_controller_1.default.addSize);
router.get("/", auth_middleware_1.attachUser, size_controller_1.default.getAllSize);
router.get("/:_id", auth_middleware_1.attachUser, size_controller_1.default.getSizeById);
router.put("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.updateSizeSchema), size_controller_1.default.updateSize);
router.delete("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, size_controller_1.default.deleteSize);
router.patch("/:_id/status", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.updateStatusSchema), size_controller_1.default.updateStatus);
exports.default = router;
//# sourceMappingURL=size.routes.js.map