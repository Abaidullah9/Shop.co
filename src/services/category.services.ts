import { StatusCode } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import categoryModel from "../models/category.model";
import { CreateCategoryDto } from "../utils/dtos/dtos/category.dto";
import { MESSAGES } from "../utils/helper/constants/messages";

const addCategory = async (categoryData: CreateCategoryDto) => {
    const newCategory = await categoryModel.create(categoryData);
    return newCategory;
}

const getAllCategory = async (isAdminUser: boolean = false) => {
    const query = isAdminUser ? {} : { isActive: true };
    const allCategories = await categoryModel.find(query);
    return allCategories;
}

const getCategoryById = async (_id: string, isAdminUser: boolean = false) => {
    const query: any = { _id };
    if (!isAdminUser) query.isActive = true;
    const categoryById = await categoryModel.findOne(query);
    return categoryById;
}

const updateCategory = async (_id: string, updateData: Partial<CreateCategoryDto>) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    const updatedCategory = await categoryModel.findByIdAndUpdate(_id, updateData, { new: true });
    if (!updatedCategory) throw new AppError(MESSAGES.CATEGORY_NOT_FOUND, StatusCode.NOT_FOUND);
    
    return updatedCategory;
}

const deleteCategory = async (_id: string) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    const deletedCategory = await categoryModel.findByIdAndDelete(_id);
    if (!deletedCategory) throw new AppError(MESSAGES.CATEGORY_NOT_FOUND, StatusCode.NOT_FOUND);
    
    return deletedCategory;
}

export default {
    addCategory,
    getAllCategory,
    getCategoryById,
    updateCategory,
    deleteCategory
}

