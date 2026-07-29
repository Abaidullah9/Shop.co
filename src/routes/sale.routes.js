"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const sale_controller_1 = __importDefault(require("../controllers/sale.controller"));
const validateResource_1 = require("../middlewares/validateResource");
const schemas_1 = require("../../shared/src/schemas");
const router = (0, express_1.Router)();
router.post("/", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.createSaleSchema), sale_controller_1.default.addSale);
router.get("/", auth_middleware_1.attachUser, sale_controller_1.default.getAllSale);
router.get("/:_id", auth_middleware_1.attachUser, sale_controller_1.default.getSaleById);
router.put("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.updateSaleSchema), sale_controller_1.default.updateSale);
router.delete("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, sale_controller_1.default.deleteSale);
router.patch("/:_id/status", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.updateStatusSchema), sale_controller_1.default.updateStatus);
exports.default = router;
//# sourceMappingURL=sale.routes.js.map