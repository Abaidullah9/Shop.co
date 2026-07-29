"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const action_controller_1 = __importDefault(require("../controllers/action.controller"));
const router = (0, express_1.Router)();
router.post("/", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, action_controller_1.default.addAction);
router.get("/", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, action_controller_1.default.getAllAction);
router.get("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, action_controller_1.default.getActionById);
router.put("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, action_controller_1.default.updateAction);
router.delete("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, action_controller_1.default.deleteAction);
exports.default = router;
//# sourceMappingURL=action.routes.js.map