import { Router } from "express";
import { attachUser } from "../middlewares/auth.middleware";
import cartController from "../controllers/cart.controller";
import { validateResource } from "../middlewares/validateResource";
import { addToCartSchema, updateCartItemSchema, objectIdParamSchema } from "../../shared/src/schemas";

const router = Router();

router.post("/", attachUser, validateResource(addToCartSchema), cartController.addCart);
router.get("/cart", attachUser, cartController.getCart);
router.patch("/item", attachUser, validateResource(updateCartItemSchema), cartController.updateCartItem);
router.delete("/item/:variantId", attachUser, cartController.removeCartItem);
router.delete("/:_id", attachUser, validateResource(objectIdParamSchema), cartController.deleteCart);

export default router;
