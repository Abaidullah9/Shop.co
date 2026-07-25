import { Router } from "express";
import { isAuthenticated, isAdmin } from "../middlewares/auth.middleware";
import shippingAddressController from "../controllers/shippingAddress.controller";
import { validateResource } from "../middlewares/validateResource";
import { createShippingAddressSchema, updateShippingAddressSchema } from "../utils/validations/schemas";

const router = Router();

router.post("/", isAuthenticated, validateResource(createShippingAddressSchema), shippingAddressController.addShippingAddress);
router.get("/", isAuthenticated, shippingAddressController.getAllShippingAddress);
router.get("/:_id", isAuthenticated, shippingAddressController.getShippingAddressById);
router.put("/:_id", isAuthenticated, validateResource(updateShippingAddressSchema), shippingAddressController.updateShippingAddress);
router.delete("/:_id", isAuthenticated, shippingAddressController.deleteShippingAddress);
router.patch("/:_id/default", isAuthenticated, shippingAddressController.setDefaultAddress);

export default router;
