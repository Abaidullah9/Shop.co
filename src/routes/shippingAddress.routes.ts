import { Router } from "express";
import { isAuthenticated, isAdmin } from "../middlewares/auth.middleware";
import shippingAddressController from "../controllers/shippingAddress.controller";

const router = Router();

router.post("/", isAuthenticated, shippingAddressController.addShippingAddress);
router.get("/", isAuthenticated, shippingAddressController.getAllShippingAddress);
router.get("/:_id", isAuthenticated, shippingAddressController.getShippingAddressById);
router.put("/:_id", isAuthenticated, shippingAddressController.updateShippingAddress);
router.delete("/:_id", isAuthenticated, shippingAddressController.deleteShippingAddress);
router.patch("/:_id/default", isAuthenticated, shippingAddressController.setDefaultAddress);

export default router;
