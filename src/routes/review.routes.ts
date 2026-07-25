import { Router } from "express";
import { isAuthenticated, isAdmin, attachUser } from "../middlewares/auth.middleware";
import reviewController from "../controllers/review.controller";
import { validateResource } from "../middlewares/validateResource";
import { createReviewSchema, updateReviewSchema } from "../utils/validations/schemas";

const router = Router();

router.post("/", attachUser, validateResource(createReviewSchema), reviewController.addReview);
router.get("/", reviewController.getAllReview);
router.get("/reviewsbyproduct/:productId", reviewController.getReviewsByProduct);
router.get("/:_id", reviewController.getReviewById);
router.put("/:_id", attachUser, validateResource(updateReviewSchema), reviewController.updateReview);
router.delete("/:_id", attachUser, reviewController.deleteReview);

export default router;
