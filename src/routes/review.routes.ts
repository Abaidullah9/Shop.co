import { Router } from "express";
import { isAuthenticated, isAdmin, attachUser } from "../middlewares/auth.middleware";
import reviewController from "../controllers/review.controller";

const router = Router();

router.post("/", attachUser, reviewController.addReview);
router.get("/", reviewController.getAllReview);
router.get("/reviewsbyproduct/:productId", reviewController.getReviewsByProduct);
router.get("/:_id", reviewController.getReviewById);
router.put("/:_id", attachUser, reviewController.updateReview);
router.delete("/:_id", attachUser, reviewController.deleteReview);

export default router;
