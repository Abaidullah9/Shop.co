"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const upload_middleware_1 = require("../middlewares/upload.middleware");
const product_controller_1 = __importDefault(require("../controllers/product.controller"));
const validateResource_1 = require("../middlewares/validateResource");
const schemas_1 = require("../../shared/src/schemas");
const router = (0, express_1.Router)();
router.post("/", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, upload_middleware_1.upload.array("images", 5), (0, validateResource_1.validateResource)(schemas_1.createProductSchema), product_controller_1.default.addProduct);
router.post("/bulk", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, upload_middleware_1.upload.single("file"), product_controller_1.default.bulkImport);
router.get("/", auth_middleware_1.attachUser, product_controller_1.default.getAllProduct);
router.get("/new-arrivals", product_controller_1.default.getNewArrivals);
router.get("/top-selling", product_controller_1.default.getTopSelling);
router.get("/related/:categoryId/:currentProductId", product_controller_1.default.getRelatedProducts);
router.get("/:_id", auth_middleware_1.attachUser, product_controller_1.default.getProductById);
router.put("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.updateProductSchema), product_controller_1.default.updateProduct);
router.delete("/:_id", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, product_controller_1.default.deleteProduct);
router.patch("/:_id/status", auth_middleware_1.isAuthenticated, auth_middleware_1.isAdmin, (0, validateResource_1.validateResource)(schemas_1.updateStatusSchema), product_controller_1.default.updateStatus);
exports.default = router;
//# sourceMappingURL=product.routes.js.map