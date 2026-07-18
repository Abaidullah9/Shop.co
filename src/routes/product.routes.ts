import { Router } from "express";
import { isAuthenticated, isAdmin, attachUser } from "../middlewares/auth.middleware";
import { upload } from "../middlewares/upload.middleware";
import productController from "../controllers/product.controller";

const router = Router();

router.post("/", isAuthenticated, isAdmin, upload.array("images", 5), productController.addProduct);
router.get("/", attachUser, productController.getAllProduct);
router.get("/new-arrivals", productController.getNewArrivals);
router.get("/top-selling", productController.getTopSelling);
router.get("/related/:categoryId/:currentProductId", productController.getRelatedProducts);
router.get("/:_id", attachUser, productController.getProductById);
router.put("/:_id", isAuthenticated, isAdmin, productController.updateProduct);
router.delete("/:_id", isAuthenticated, isAdmin, productController.deleteProduct);
router.patch("/:_id/status", isAuthenticated, isAdmin, productController.updateStatus);

export default router;
