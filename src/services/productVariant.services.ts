import productVariantModel from "../models/productVariant.model";
import productModel from "../models/product.model";
import colorModel from "../models/color.model";
import sizeModel from "../models/size.model";

import { CreateProductVariantDto } from "../utils/dtos/dtos/productVariant.dto";
import { MESSAGES } from "../utils/helper/constants/messages";

const addProductVariant = async (productVariantData: CreateProductVariantDto) => {
    // 1. Reference Validation
    const product = await productModel.findById(productVariantData.productId);
    if (!product) throw new Error(MESSAGES.REFERENCED_PRODUCT_NOT_FOUND);
    
    if (productVariantData.colorId) {
        const color = await colorModel.findById(productVariantData.colorId);
        if (!color) throw new Error(MESSAGES.REFERENCED_COLOR_NOT_FOUND);
    }
    
    if (productVariantData.sizeId) {
        const size = await sizeModel.findById(productVariantData.sizeId);
        if (!size) throw new Error(MESSAGES.REFERENCED_SIZE_NOT_FOUND);
    }

    // 2. SKU Uniqueness
    const existingSku = await productVariantModel.findOne({ sku: productVariantData.sku });
    if (existingSku) throw new Error(MESSAGES.SKU_ALREADY_EXISTS);

    const newProductVariant = await productVariantModel.create(productVariantData);
    return newProductVariant;
}

const getAllProductVariant = async (isAdminUser: boolean = false) => {
    const query = isAdminUser ? {} : { isActive: true };
    const allProductsVariants = await productVariantModel.find(query);
    return allProductsVariants;
}

const getProductVariantById = async (_id: string, isAdminUser: boolean = false) => {
    const query: any = { _id };
    if (!isAdminUser) query.isActive = true;
    const productVariantId = await productVariantModel.findOne(query);
    return productVariantId;
}

const updateProductVariant = async (_id: string, updateData: Partial<CreateProductVariantDto>) => {
    if (!_id) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);
    
    if (updateData.sku) {
        const existingSku = await productVariantModel.findOne({ sku: updateData.sku, _id: { $ne: _id } });
        if (existingSku) throw new Error(MESSAGES.SKU_ALREADY_EXISTS);
    }

    const updatedProductVariant = await productVariantModel.findByIdAndUpdate(_id, updateData, { new: true });
    if (!updatedProductVariant) throw new Error(MESSAGES.PRODUCTVARIANT_NOT_FOUND);
    
    return updatedProductVariant;
}

const deleteProductVariant = async (_id: string) => {
    if (!_id) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);
    
    const deletedProductVariant = await productVariantModel.findByIdAndDelete(_id);
    if (!deletedProductVariant) throw new Error(MESSAGES.PRODUCTVARIANT_NOT_FOUND);
    
    return deletedProductVariant;
}

const updateStatus = async (_id: string, isActive: boolean) => {
    if (!_id) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);
    
    const updatedProductVariant = await productVariantModel.findByIdAndUpdate(_id, { isActive }, { new: true });
    if (!updatedProductVariant) throw new Error(MESSAGES.PRODUCTVARIANT_NOT_FOUND);
    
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

