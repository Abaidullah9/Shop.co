import { Router } from "express";
import { isAuthenticated, isAdmin, attachUser } from "../middlewares/auth.middleware";
import cartController from "../controllers/cart.controller";
import { generalApiLimiter } from "../middlewares/rateLimiter";

const router = Router();

router.post("/", generalApiLimiter, attachUser, cartController.addCart);
router.get("/cart", attachUser, cartController.getCart);
router.patch("/item", attachUser, cartController.updateCartItem);
router.delete("/item/:variantId", attachUser, cartController.removeCartItem);
router.delete("/:_id", attachUser, cartController.deleteCart);

export default router;
