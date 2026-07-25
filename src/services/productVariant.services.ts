import productVariantModel from "../models/productVariant.model";
import productModel from "../models/product.model";
import colorModel from "../models/color.model";
import sizeModel from "../models/size.model";

import { CreateProductVariantDto } from "../utils/dtos/dtos/productVariant.dto";
import { MESSAGES } from "../utils/helper/constants/messages";
import { AppError } from "../utils/helper/AppError";
import { StatusCode } from "../utils/helper/constants/enum";
import { reactivateIfRestocked } from "../utils/helper/service.helpers";

const addProductVariant = async (productVariantData: CreateProductVariantDto) => {
    // 1. Reference Validation
    const product = await productModel.findById(productVariantData.productId);
    if (!product) throw new AppError(MESSAGES.REFERENCED_PRODUCT_NOT_FOUND, StatusCode.NOT_FOUND);
    
    if (productVariantData.colorId) {
        const color = await colorModel.findById(productVariantData.colorId);
        if (!color) throw new AppError(MESSAGES.REFERENCED_COLOR_NOT_FOUND, StatusCode.NOT_FOUND);
    }
    
    if (productVariantData.sizeId) {
        const size = await sizeModel.findById(productVariantData.sizeId);
        if (!size) throw new AppError(MESSAGES.REFERENCED_SIZE_NOT_FOUND, StatusCode.NOT_FOUND);
    }

    // 2. SKU Uniqueness
    const existingSku = await productVariantModel.findOne({ sku: productVariantData.sku });
    if (existingSku) throw new AppError(MESSAGES.SKU_ALREADY_EXISTS, StatusCode.BAD_REQUEST);

    const newProductVariant = await productVariantModel.create(productVariantData);
    return newProductVariant;
}

const getAllProductVariant = async (isAdminUser: boolean = false, productId?: string) => {
    const query: any = { isDeleted: false };
    if (!isAdminUser) query.isActive = true;
    if (productId) query.productId = productId;
    const allProductsVariants = await productVariantModel.find(query);
    return allProductsVariants;
}

const getProductVariantById = async (_id: string, isAdminUser: boolean = false) => {
    const query: any = { _id, isDeleted: false };
    if (!isAdminUser) query.isActive = true;
    const productVariantId = await productVariantModel.findOne(query);
    return productVariantId;
}

const updateProductVariant = async (_id: string, updateData: Partial<CreateProductVariantDto>) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    if (updateData.sku) {
        const existingSku = await productVariantModel.findOne({ sku: updateData.sku, _id: { $ne: _id } });
        if (existingSku) throw new AppError(MESSAGES.SKU_ALREADY_EXISTS, StatusCode.BAD_REQUEST);
    }

    const updatedProductVariant = await productVariantModel.findByIdAndUpdate(_id, updateData, { returnDocument: 'after' });
    if (!updatedProductVariant) throw new AppError(MESSAGES.PRODUCTVARIANT_NOT_FOUND, StatusCode.NOT_FOUND);
    
    if (updateData.stockQuantity !== undefined && updateData.stockQuantity > 0 && (updateData as any).isActive !== false) {
        await reactivateIfRestocked(updatedProductVariant, null);
    }
    
    return updatedProductVariant;
}

const deleteProductVariant = async (_id: string) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    const deletedProductVariant = await productVariantModel.findByIdAndUpdate(_id, { isDeleted: true }, { returnDocument: 'after' });
    if (!deletedProductVariant) throw new AppError(MESSAGES.PRODUCTVARIANT_NOT_FOUND, StatusCode.NOT_FOUND);
    
    return deletedProductVariant;
}

const updateStatus = async (_id: string, isActive: boolean) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    const updatedProductVariant = await productVariantModel.findByIdAndUpdate(_id, { isActive }, { returnDocument: 'after' });
    if (!updatedProductVariant) throw new AppError(MESSAGES.PRODUCTVARIANT_NOT_FOUND, StatusCode.NOT_FOUND);
    
    return updatedProductVariant;
}

export default {
    addProductVariant,
    getAllProductVariant,
    getProductVariantById,
    updateProductVariant,
    deleteProductVariant,
    updateStatus
}

