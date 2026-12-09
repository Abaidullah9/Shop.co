import { Router } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
import shippingAddressController from "../controllers/shippingAddress.controller";
import { validateResource } from "../middlewares/validateResource";
import {
    createShippingAddressSchema,
    updateShippingAddressSchema,
    objectIdParamSchema,
} from "../../shared/src/schemas";

const router = Router();

router.post("/", isAuthenticated, validateResource(createShippingAddressSchema), shippingAddressController.addShippingAddress);
router.get("/", isAuthenticated, shippingAddressController.getAllShippingAddress);
router.get("/:_id", isAuthenticated, validateResource(objectIdParamSchema), shippingAddressController.getShippingAddressById);
router.put("/:_id", isAuthenticated, validateResource(updateShippingAddressSchema), shippingAddressController.updateShippingAddress);
router.delete("/:_id", isAuthenticated, validateResource(objectIdParamSchema), shippingAddressController.deleteShippingAddress);
router.patch("/:_id/default", isAuthenticated, validateResource(objectIdParamSchema), shippingAddressController.setDefaultAddress);

export default router;
