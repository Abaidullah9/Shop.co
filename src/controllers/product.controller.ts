import { Request, Response } from "express";
import catchAsync from "../utils/helper/catchAsync";
import { CreateProductDto } from "../utils/dtos/product.dto";
import productServices from "../services/product.services";
import { MESSAGES } from "../utils/helper/constants/messages";
import { StatusCode } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import { uploadImageToCloudinary, deleteImageFromCloudinary } from "../utils/helper/cloudinary";

const addProduct = catchAsync(async (req: Request, res: Response) => {
    const body: CreateProductDto = { ...req.body };
    let uploadedImages: { url: string; public_id: string }[] = [];

    if (req.files && Array.isArray(req.files) && req.files.length > 0) {
        uploadedImages = await Promise.all(
            req.files.map((file) => uploadImageToCloudinary(file.buffer, "ecommerce/products"))
        );

        body.productImages = uploadedImages.map((img, index) => ({
            url: img.url,
            isPrimary: index === 0,
        }));
    }

    try {
        const addedProduct = await productServices.addProduct(body);
        res.status(StatusCode.CREATED).json({
            success: true,
            message: MESSAGES.PRODUCT_ADDED_SUCCESSFULLY,
            data: addedProduct,
        });
    } catch (error) {
        if (uploadedImages.length > 0) {
            await Promise.allSettled(uploadedImages.map((img) => deleteImageFromCloudinary(img.public_id)));
        }
        throw error;
    }
});

const getAllProduct = catchAsync(async (req: Request, res: Response) => {
    const allProducts = await productServices.getAllProduct(req.query, Boolean(req.isAdmin));
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.ALL_PRODUCTS_FETCHED_SUCCESSFULLY,
        data: allProducts,
    });
});

const getProductById = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const productById = await productServices.getProductById(_id as string, Boolean(req.isAdmin));
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.PRODUCT_FETCHED_SUCCESSFULLY,
        data: productById,
    });
});

const getRelatedProducts = catchAsync(async (req: Request, res: Response) => {
    const { categoryId, currentProductId } = req.params;
    const relatedProducts = await productServices.getRelatedProducts(
        categoryId as string,
        currentProductId as string
    );
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.RELATED_PRODUCTS_FETCHED_SUCCESSFULLY,
        data: relatedProducts,
    });
});

const getNewArrivals = catchAsync(async (_req: Request, res: Response) => {
    const newArrivals = await productServices.getNewArrivals();
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.NEW_ARRIVALS_FETCHED_SUCCESSFULLY,
        data: newArrivals,
    });
});

const getTopSelling = catchAsync(async (_req: Request, res: Response) => {
    const topSelling = await productServices.getTopSelling();
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.TOP_SELLING_PRODUCTS_FETCHED_SUCCESSFULLY,
        data: topSelling,
    });
});

const updateProduct = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const updateData: Record<string, unknown> = { ...req.body };
    let uploadedImages: { url: string; public_id: string }[] = [];

    const hasExistingImagesField = Object.prototype.hasOwnProperty.call(updateData, "existingImages");
    const hasNewFiles = Boolean(req.files && Array.isArray(req.files) && req.files.length > 0);

    // Only replace productImages when existingImages or new uploads were explicitly provided
    if (hasExistingImagesField || hasNewFiles) {
        let imagesToKeep: { url: string; isPrimary?: boolean; colorId?: string }[] = [];

        if (typeof updateData.existingImages === "string") {
            try {
                const parsed = JSON.parse(updateData.existingImages);
                if (Array.isArray(parsed)) imagesToKeep = parsed;
            } catch {
                imagesToKeep = [];
            }
        } else if (Array.isArray(updateData.existingImages)) {
            imagesToKeep = updateData.existingImages;
        }
        delete updateData.existingImages;

        if (hasNewFiles && Array.isArray(req.files)) {
            uploadedImages = await Promise.all(
                req.files.map((file) => uploadImageToCloudinary(file.buffer, "ecommerce/products"))
            );
            const newImages = uploadedImages.map((img) => ({
                url: img.url,
                isPrimary: false,
            }));
            imagesToKeep.push(...newImages);
        }

        if (imagesToKeep.length > 0 && !imagesToKeep.some((img) => img.isPrimary)) {
            const firstImg = imagesToKeep[0];
            if (firstImg) firstImg.isPrimary = true;
        }

        updateData.productImages = imagesToKeep;
    } else {
        delete updateData.existingImages;
    }

    try {
        const updatedProduct = await productServices.updateProduct(_id as string, updateData);
        res.status(StatusCode.OK).json({
            success: true,
            message: MESSAGES.PRODUCT_UPDATED_SUCCESSFULLY,
            data: updatedProduct,
        });
    } catch (error) {
        if (uploadedImages.length > 0) {
            await Promise.allSettled(uploadedImages.map((img) => deleteImageFromCloudinary(img.public_id)));
        }
        throw error;
    }
});

const deleteProduct = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const deletedProduct = await productServices.deleteProduct(_id as string);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.PRODUCT_DELETED_SUCCESSFULLY,
        data: deletedProduct,
    });
});

const updateStatus = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const status = (req.body.status ?? req.body.isActive) as boolean;
    const updatedProduct = await productServices.updateStatus(_id as string, status);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.PRODUCT_STATUS_UPDATED_SUCCESSFULLY,
        data: updatedProduct,
    });
});

const bulkImport = catchAsync(async (req: Request, res: Response) => {
    if (!req.file) throw new AppError("No CSV file uploaded", StatusCode.BAD_REQUEST);
    const result = await productServices.bulkImport(req.file.buffer);
    const message = `Imported ${result.succeeded} of ${result.total} products${result.failed > 0 ? ` (${result.failed} failed)` : ""}`;
    res
        .status(result.failed > 0 && result.succeeded === 0 ? StatusCode.BAD_REQUEST : StatusCode.OK)
        .json({
            success: result.succeeded > 0,
            message,
            data: result,
        });
});

export default {
    addProduct,
    getAllProduct,
    getProductById,
    getRelatedProducts,
    getNewArrivals,
    getTopSelling,
    updateProduct,
    deleteProduct,
    updateStatus,
    bulkImport,
};
