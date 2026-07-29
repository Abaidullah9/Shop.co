"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const shippingAddress_controller_1 = __importDefault(require("../controllers/shippingAddress.controller"));
const validateResource_1 = require("../middlewares/validateResource");
const schemas_1 = require("../../shared/src/schemas");
const router = (0, express_1.Router)();
router.post("/", auth_middleware_1.isAuthenticated, (0, validateResource_1.validateResource)(schemas_1.createShippingAddressSchema), shippingAddress_controller_1.default.addShippingAddress);
router.get("/", auth_middleware_1.isAuthenticated, shippingAddress_controller_1.default.getAllShippingAddress);
router.get("/:_id", auth_middleware_1.isAuthenticated, shippingAddress_controller_1.default.getShippingAddressById);
router.put("/:_id", auth_middleware_1.isAuthenticated, (0, validateResource_1.validateResource)(schemas_1.updateShippingAddressSchema), shippingAddress_controller_1.default.updateShippingAddress);
router.delete("/:_id", auth_middleware_1.isAuthenticated, shippingAddress_controller_1.default.deleteShippingAddress);
router.patch("/:_id/default", auth_middleware_1.isAuthenticated, shippingAddress_controller_1.default.setDefaultAddress);
exports.default = router;
//# sourceMappingURL=shippingAddress.routes.js.map