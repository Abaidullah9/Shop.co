import { Router } from "express";
import { isAuthenticated, isAdmin, attachUser } from "../middlewares/auth.middleware";
import cartController from "../controllers/cart.controller";
import { generalApiLimiter } from "../middlewares/rateLimiter";
import { validateResource } from "../middlewares/validateResource";
import { addToCartSchema } from "../utils/validations/schemas";

const router = Router();

router.post("/", generalApiLimiter, attachUser, validateResource(addToCartSchema), cartController.addCart);
router.get("/cart", attachUser, cartController.getCart);
router.patch("/item", attachUser, validateResource(addToCartSchema), cartController.updateCartItem);
router.delete("/item/:variantId", attachUser, cartController.removeCartItem);
router.delete("/:_id", attachUser, cartController.deleteCart);

export default router;
