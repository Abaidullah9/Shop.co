import { Request, Response } from "express";
import catchAsync from "../utils/helper/catchAsync";
import { CreateProductDto } from "../utils/dtos/dtos/product.dto";
import productServices from "../services/product.services";
import { MESSAGES } from "../utils/helper/constants/messages";
import { StatusCode } from "../utils/helper/constants/enum";
import roleModel from "../models/role.model";
import { AppError } from "../utils/helper/AppError";

import { uploadImageToCloudinary, deleteImageFromCloudinary } from "../utils/helper/cloudinary";

const addProduct = catchAsync(async (req: Request, res: Response) => {
    const body: CreateProductDto = req.body;
    let uploadedImages: { url: string, public_id: string }[] = [];

    // If files are uploaded (via upload.array('images')), upload them to Cloudinary
    if (req.files && Array.isArray(req.files)) {
        const uploadPromises = req.files.map(file => uploadImageToCloudinary(file.buffer, "ecommerce/products"));
        uploadedImages = await Promise.all(uploadPromises);

        // Map URLs to the expected productImages format
        body.productImages = uploadedImages.map((img, index) => ({
            url: img.url,
            isPrimary: index === 0 // Make the first image primary by default
        }));
    }

    try {
        const addedProduct = await productServices.addProduct(body);
        res.status(StatusCode.CREATED).json({ success: true, message: MESSAGES.PRODUCT_ADDED_SUCCESSFULLY, data: addedProduct });
    } catch (error) {
        if (uploadedImages.length > 0) {
            for (const img of uploadedImages) {
                await deleteImageFromCloudinary(img.public_id).catch(() => { }); // silent fail on cleanup
            }
        }
        throw error;
    }
});

const getAllProduct = catchAsync(async (req: Request, res: Response) => {
    const query = req.query;
    let isAdminUser = false;
    if (req.user) {
        const role = await roleModel.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin") {
            isAdminUser = true;
        }
    }
    const allProducts = await productServices.getAllProduct(query, isAdminUser);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ALL_PRODUCTS_FETCHED_SUCCESSFULLY, data: allProducts });
});

const getProductById = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    let isAdminUser = false;
    if (req.user) {
        const role = await roleModel.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin") {
            isAdminUser = true;
        }
    }
    const productById = await productServices.getProductById(_id as string, isAdminUser);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.PRODUCT_FETCHED_SUCCESSFULLY, data: productById });
});

const getRelatedProducts = catchAsync(async (req: Request, res: Response) => {
    const { categoryId, currentProductId } = req.params;
    const relatedProducts = await productServices.getRelatedProducts(categoryId as string, currentProductId as string);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.RELATED_PRODUCTS_FETCHED_SUCCESSFULLY, data: relatedProducts });
});

const getNewArrivals = catchAsync(async (req: Request, res: Response) => {
    const newArrivals = await productServices.getNewArrivals();
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.NEW_ARRIVALS_FETCHED_SUCCESSFULLY, data: newArrivals });
});

const getTopSelling = catchAsync(async (req: Request, res: Response) => {
    const topSelling = await productServices.getTopSelling();
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.TOP_SELLING_PRODUCTS_FETCHED_SUCCESSFULLY, data: topSelling });
});

const updateProduct = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const updateData: any = { ...req.body };
    let uploadedImages: { url: string, public_id: string }[] = [];

    // If existingImages is sent as a string (from FormData), parse it
    if (typeof updateData.existingImages === 'string') {
        try {
            updateData.existingImages = JSON.parse(updateData.existingImages);
        } catch {
            delete updateData.existingImages;
        }
    }

    // Determine which images to keep (those in existingImages)
    const imagesToKeep = updateData.existingImages || [];
    delete updateData.existingImages;

    // Upload new images if provided
    if (req.files && Array.isArray(req.files) && req.files.length > 0) {
        const uploadPromises = req.files.map(file => uploadImageToCloudinary(file.buffer, "ecommerce/products"));
        uploadedImages = await Promise.all(uploadPromises);
        
        // Combine kept images with new ones
        const newImages = uploadedImages.map((img, index) => ({
            url: img.url,
            isPrimary: false
        }));
        
        imagesToKeep.push(...newImages);
    }

    // Ensure at least one image is primary
    if (imagesToKeep.length > 0) {
        const hasPrimary = imagesToKeep.some((img: any) => img.isPrimary);
        if (!hasPrimary) {
            imagesToKeep[0].isPrimary = true;
        }
    }

    updateData.productImages = imagesToKeep;
    
    try {
        const updatedProduct = await productServices.updateProduct(_id as string, updateData);
        res.status(StatusCode.OK).json({ success: true, message: MESSAGES.PRODUCT_UPDATED_SUCCESSFULLY, data: updatedProduct });
    } catch (error) {
        // Clean up uploaded images if DB update fails
        if (uploadedImages.length > 0) {
            for (const img of uploadedImages) {
                await deleteImageFromCloudinary(img.public_id).catch(() => {});
            }
        }
        throw error;
    }
});

const deleteProduct = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const deletedProduct = await productServices.deleteProduct(_id as string);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.PRODUCT_DELETED_SUCCESSFULLY, data: deletedProduct });
});

const updateStatus = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const { status } = req.body;
    const updatedProduct = await productServices.updateStatus(_id as string, status);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.PRODUCT_STATUS_UPDATED_SUCCESSFULLY, data: updatedProduct });
});

const bulkImport = catchAsync(async (req: Request, res: Response) => {
    if (!req.file) throw new AppError('No CSV file uploaded', StatusCode.BAD_REQUEST);
    const result = await productServices.bulkImport(req.file.buffer);
    const message = `Imported ${result.succeeded} of ${result.total} products${result.failed > 0 ? ` (${result.failed} failed)` : ''}`;
    res.status(result.failed > 0 && result.succeeded === 0 ? StatusCode.BAD_REQUEST : StatusCode.OK).json({
        success: result.succeeded > 0,
        message,
        data: {
            total: result.total,
            succeeded: result.succeeded,
            failed: result.failed,
            errors: result.errors,
            products: result.products,
        }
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
    bulkImport
}

