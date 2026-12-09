import { StatusCode } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import categoryModel from "../models/category.model";
import { CreateCategoryDto } from "../utils/dtos/category.dto";
import { MESSAGES } from "../utils/helper/constants/messages";
import { escapeRegex, validateObjectId } from "../utils/helper/helper.functions";

const addCategory = async (categoryData: CreateCategoryDto) => {
    const existingCategory = await categoryModel.findOne({
        categoryName: { $regex: new RegExp(`^${escapeRegex(categoryData.categoryName)}$`, "i") },
    });
    if (existingCategory) throw new AppError("Category with this name already exists", StatusCode.CONFLICT);

    return categoryModel.create(categoryData);
};

const getAllCategory = async (isAdminUser = false) => {
    const query = isAdminUser ? {} : { isActive: true };
    return categoryModel.find(query);
};

const getCategoryById = async (_id: string, isAdminUser = false) => {
    validateObjectId(_id, "category ID");
    const query: Record<string, unknown> = { _id };
    if (!isAdminUser) query.isActive = true;
    return categoryModel.findOne(query);
};

const updateCategory = async (_id: string, updateData: Partial<CreateCategoryDto>) => {
    validateObjectId(_id, "category ID");

    if (updateData.categoryName) {
        const existingCategory = await categoryModel.findOne({
            categoryName: { $regex: new RegExp(`^${escapeRegex(updateData.categoryName)}$`, "i") },
            _id: { $ne: _id },
        });
        if (existingCategory) throw new AppError("Category with this name already exists", StatusCode.CONFLICT);
    }

    const updatedCategory = await categoryModel.findByIdAndUpdate(_id, updateData, {
        returnDocument: "after",
        runValidators: true,
    });
    if (!updatedCategory) throw new AppError(MESSAGES.CATEGORY_NOT_FOUND, StatusCode.NOT_FOUND);
    return updatedCategory;
};

const deleteCategory = async (_id: string) => {
    validateObjectId(_id, "category ID");
    const deletedCategory = await categoryModel.findByIdAndDelete(_id);
    if (!deletedCategory) throw new AppError(MESSAGES.CATEGORY_NOT_FOUND, StatusCode.NOT_FOUND);
    return deletedCategory;
};

export default {
    addCategory,
    getAllCategory,
    getCategoryById,
    updateCategory,
    deleteCategory,
};
