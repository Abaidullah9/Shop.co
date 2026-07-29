"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const cart_controller_1 = __importDefault(require("../controllers/cart.controller"));
const validateResource_1 = require("../middlewares/validateResource");
const schemas_1 = require("../../shared/src/schemas");
const router = (0, express_1.Router)();
router.post("/", auth_middleware_1.attachUser, (0, validateResource_1.validateResource)(schemas_1.addToCartSchema), cart_controller_1.default.addCart);
router.get("/cart", auth_middleware_1.attachUser, cart_controller_1.default.getCart);
router.patch("/item", auth_middleware_1.attachUser, (0, validateResource_1.validateResource)(schemas_1.addToCartSchema), cart_controller_1.default.updateCartItem);
router.delete("/item/:variantId", auth_middleware_1.attachUser, cart_controller_1.default.removeCartItem);
router.delete("/:_id", auth_middleware_1.attachUser, cart_controller_1.default.deleteCart);
exports.default = router;
//# sourceMappingURL=cart.routes.js.map