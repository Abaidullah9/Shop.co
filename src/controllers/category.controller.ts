import { Request, Response } from "express";
import catchAsync from "../utils/helper/catchAsync";
import { CreateCategoryDto } from "../utils/dtos/dtos/category.dto";
import categoryServices from "../services/category.services";
import { MESSAGES } from "../utils/helper/constants/messages";
import { StatusCode } from "../utils/helper/constants/enum";
import roleModel from "../models/role.model";

const addCategory = catchAsync(async (req: Request, res: Response) => {
    const body: CreateCategoryDto = req.body;
    const addedCategory = await categoryServices.addCategory(body);
    res.status(StatusCode.CREATED).json({ success: true, message: MESSAGES.CATEGORY_ADDED_SUCCESSFULLY, data: addedCategory });
});

const getAllCategory = catchAsync(async (req: Request, res: Response) => {
    let isAdminUser = false;
    if (req.user) {
        const role = await roleModel.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin") isAdminUser = true;
    }
    const allCategories = await categoryServices.getAllCategory(isAdminUser);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ALL_CATEGORYS_FETCHED_SUCCESSFULLY, data: allCategories });
});

const getCategoryById = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    let isAdminUser = false;
    if (req.user) {
        const role = await roleModel.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin") isAdminUser = true;
    }
    const categoryById = await categoryServices.getCategoryById(_id as string, isAdminUser);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.CATEGORY_FETCHED_SUCCESSFULLY, data: categoryById });
});

const updateCategory = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const updateData = req.body;
    const updatedCategory = await categoryServices.updateCategory(_id as string, updateData);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.CATEGORY_UPDATED_SUCCESSFULLY, data: updatedCategory });
});

const deleteCategory = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const deletedCategory = await categoryServices.deleteCategory(_id as string);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.CATEGORY_DELETED_SUCCESSFULLY, data: deletedCategory });
});

export default {
    addCategory,
    getAllCategory,
    getCategoryById,
    updateCategory,
    deleteCategory
}

