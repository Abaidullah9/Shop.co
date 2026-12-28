import { Router } from "express";
import { isAuthenticated, isAdmin, attachUser } from "../middlewares/auth.middleware";
import { upload, csvUpload, verifyImageMagicBytes } from "../middlewares/upload.middleware";
import productController from "../controllers/product.controller";
import { validateResource } from "../middlewares/validateResource";
import {
    createProductSchema,
    updateProductSchema,
    updateStatusSchema,
    objectIdParamSchema,
} from "../../shared/src/schemas";

const router = Router();

router.post("/", isAuthenticated, isAdmin, upload.array("images", 5), verifyImageMagicBytes, validateResource(createProductSchema), productController.addProduct);
router.post("/bulk", isAuthenticated, isAdmin, csvUpload.single("file"), productController.bulkImport);
router.get("/", attachUser, productController.getAllProduct);
router.get("/new-arrivals", productController.getNewArrivals);
router.get("/top-selling", productController.getTopSelling);
router.get("/related/:categoryId/:currentProductId", productController.getRelatedProducts);
router.get("/:_id", attachUser, validateResource(objectIdParamSchema), productController.getProductById);
router.put("/:_id", isAuthenticated, isAdmin, upload.array("images", 5), verifyImageMagicBytes, validateResource(updateProductSchema), productController.updateProduct);
router.delete("/:_id", isAuthenticated, isAdmin, validateResource(objectIdParamSchema), productController.deleteProduct);
router.patch("/:_id/status", isAuthenticated, isAdmin, validateResource(updateStatusSchema), productController.updateStatus);

export default router;
