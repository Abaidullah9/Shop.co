"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const catchAsync_1 = __importDefault(require("../utils/helper/catchAsync"));
const product_services_1 = __importDefault(require("../services/product.services"));
const messages_1 = require("../utils/helper/constants/messages");
const enum_1 = require("../utils/helper/constants/enum");
const role_model_1 = __importDefault(require("../models/role.model"));
const AppError_1 = require("../utils/helper/AppError");
const cloudinary_1 = require("../utils/helper/cloudinary");
const addProduct = (0, catchAsync_1.default)(async (req, res) => {
    const body = req.body;
    let uploadedImages = [];
    // If files are uploaded (via upload.array('images')), upload them to Cloudinary
    if (req.files && Array.isArray(req.files)) {
        const uploadPromises = req.files.map(file => (0, cloudinary_1.uploadImageToCloudinary)(file.buffer, "ecommerce/products"));
        uploadedImages = await Promise.all(uploadPromises);
        // Map URLs to the expected productImages format
        body.productImages = uploadedImages.map((img, index) => ({
            url: img.url,
            isPrimary: index === 0 // Make the first image primary by default
        }));
    }
    try {
        const addedProduct = await product_services_1.default.addProduct(body);
        res.status(enum_1.StatusCode.CREATED).json({ success: true, message: messages_1.MESSAGES.PRODUCT_ADDED_SUCCESSFULLY, data: addedProduct });
    }
    catch (error) {
        if (uploadedImages.length > 0) {
            for (const img of uploadedImages) {
                await (0, cloudinary_1.deleteImageFromCloudinary)(img.public_id).catch(() => { }); // silent fail on cleanup
            }
        }
        throw error;
    }
});
const getAllProduct = (0, catchAsync_1.default)(async (req, res) => {
    const query = req.query;
    let isAdminUser = false;
    if (req.user) {
        const role = await role_model_1.default.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin") {
            isAdminUser = true;
        }
    }
    const allProducts = await product_services_1.default.getAllProduct(query, isAdminUser);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ALL_PRODUCTS_FETCHED_SUCCESSFULLY, data: allProducts });
});
const getProductById = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    let isAdminUser = false;
    if (req.user) {
        const role = await role_model_1.default.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin") {
            isAdminUser = true;
        }
    }
    const productById = await product_services_1.default.getProductById(_id, isAdminUser);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.PRODUCT_FETCHED_SUCCESSFULLY, data: productById });
});
const getRelatedProducts = (0, catchAsync_1.default)(async (req, res) => {
    const { categoryId, currentProductId } = req.params;
    const relatedProducts = await product_services_1.default.getRelatedProducts(categoryId, currentProductId);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.RELATED_PRODUCTS_FETCHED_SUCCESSFULLY, data: relatedProducts });
});
const getNewArrivals = (0, catchAsync_1.default)(async (req, res) => {
    const newArrivals = await product_services_1.default.getNewArrivals();
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.NEW_ARRIVALS_FETCHED_SUCCESSFULLY, data: newArrivals });
});
const getTopSelling = (0, catchAsync_1.default)(async (req, res) => {
    const topSelling = await product_services_1.default.getTopSelling();
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.TOP_SELLING_PRODUCTS_FETCHED_SUCCESSFULLY, data: topSelling });
});
const updateProduct = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const updateData = req.body;
    const updatedProduct = await product_services_1.default.updateProduct(_id, updateData);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.PRODUCT_UPDATED_SUCCESSFULLY, data: updatedProduct });
});
const deleteProduct = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const deletedProduct = await product_services_1.default.deleteProduct(_id);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.PRODUCT_DELETED_SUCCESSFULLY, data: deletedProduct });
});
const updateStatus = (0, catchAsync_1.default)(async (req, res) => {
    const { _id } = req.params;
    const { status } = req.body;
    const updatedProduct = await product_services_1.default.updateStatus(_id, status);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.PRODUCT_STATUS_UPDATED_SUCCESSFULLY, data: updatedProduct });
});
const bulkImport = (0, catchAsync_1.default)(async (req, res) => {
    if (!req.file)
        throw new AppError_1.AppError('No CSV file uploaded', enum_1.StatusCode.BAD_REQUEST);
    const importedProducts = await product_services_1.default.bulkImport(req.file.buffer);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: `Imported ${importedProducts.length} products`, data: importedProducts });
});
exports.default = {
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
};
//# sourceMappingURL=product.controller.js.map