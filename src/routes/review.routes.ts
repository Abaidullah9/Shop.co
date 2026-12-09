import { Router } from "express";
import { isAuthenticated, isAdmin, attachUser } from "../middlewares/auth.middleware";
import reviewController from "../controllers/review.controller";
import { validateResource } from "../middlewares/validateResource";
import { createReviewSchema, updateReviewSchema, objectIdParamSchema } from "../../shared/src/schemas";

const router = Router();

router.post("/", attachUser, validateResource(createReviewSchema), reviewController.addReview);
router.get("/", attachUser, reviewController.getAllReview);
router.get("/reviewsbyproduct/:productId", reviewController.getReviewsByProduct);
router.get("/:_id", validateResource(objectIdParamSchema), reviewController.getReviewById);
router.put("/:_id", attachUser, validateResource(updateReviewSchema), reviewController.updateReview);
router.delete("/admin/:_id", isAuthenticated, isAdmin, validateResource(objectIdParamSchema), reviewController.adminDeleteReview);
router.delete("/:_id", attachUser, validateResource(objectIdParamSchema), reviewController.deleteReview);

export default router;
