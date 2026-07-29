"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const review_controller_1 = __importDefault(require("../controllers/review.controller"));
const validateResource_1 = require("../middlewares/validateResource");
const schemas_1 = require("../../shared/src/schemas");
const router = (0, express_1.Router)();
router.post("/", auth_middleware_1.attachUser, (0, validateResource_1.validateResource)(schemas_1.createReviewSchema), review_controller_1.default.addReview);
router.get("/", review_controller_1.default.getAllReview);
router.get("/reviewsbyproduct/:productId", review_controller_1.default.getReviewsByProduct);
router.get("/:_id", review_controller_1.default.getReviewById);
router.put("/:_id", auth_middleware_1.attachUser, (0, validateResource_1.validateResource)(schemas_1.updateReviewSchema), review_controller_1.default.updateReview);
router.delete("/:_id", auth_middleware_1.attachUser, review_controller_1.default.deleteReview);
exports.default = router;
//# sourceMappingURL=review.routes.js.map