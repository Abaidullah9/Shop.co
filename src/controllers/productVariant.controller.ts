import { Request, Response } from "express";
import catchAsync from "../utils/helper/catchAsync";
import { CreateProductVariantDto } from "../utils/dtos/dtos/productVariant.dto";
import productVariantServices from "../services/productVariant.services";
import { MESSAGES } from "../utils/helper/constants/messages";
import { StatusCode } from "../utils/helper/constants/enum";
import roleModel from "../models/role.model";

const addProductVariant = catchAsync(async (req: Request, res: Response) => {
    const body: CreateProductVariantDto = req.body;
    const productVariant = await productVariantServices.addProductVariant(body);
    res.status(StatusCode.CREATED).json({ success: true, message: MESSAGES.PRODUCTVARIANT_ADDED_SUCCESSFULLY, data: productVariant });
});

const getAllProductVariant = catchAsync(async (req: Request, res: Response) => {
    let isAdminUser = false;
    if (req.user) {
        const role = await roleModel.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin") isAdminUser = true;
    }
    const productId = req.query.productId as string | undefined;
    const allProductVariants = await productVariantServices.getAllProductVariant(isAdminUser, productId);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ALL_PRODUCTVARIANTS_FETCHED_SUCCESSFULLY, data: allProductVariants });
});

const getProductVariantById = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    let isAdminUser = false;
    if (req.user) {
        const role = await roleModel.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin") isAdminUser = true;
    }
    const productVariantById = await productVariantServices.getProductVariantById(_id as string, isAdminUser);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.PRODUCTVARIANT_FETCHED_SUCCESSFULLY, data: productVariantById });
});

const updateProductVariant = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const updateData = req.body;
    const updatedProductVariant = await productVariantServices.updateProductVariant(_id as string, updateData);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.PRODUCTVARIANT_UPDATED_SUCCESSFULLY, data: updatedProductVariant });
});

const deleteProductVariant = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const deletedProductVariant = await productVariantServices.deleteProductVariant(_id as string);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.PRODUCTVARIANT_DELETED_SUCCESSFULLY, data: deletedProductVariant });
});

const updateStatus = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const { status } = req.body;
    const updatedProductVariant = await productVariantServices.updateStatus(_id as string, status);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.PRODUCTVARIANT_STATUS_UPDATED_SUCCESSFULLY, data: updatedProductVariant });
});

export default {
    addProductVariant,
    getAllProductVariant,
    getProductVariantById,
    updateProductVariant,
    deleteProductVariant,
    updateStatus
}

