import { StatusCode } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import brandModel from "../models/brand.model";
import { CreateBrandDto } from "../utils/dtos/brand.dto";
import { MESSAGES } from "../utils/helper/constants/messages";
import { escapeRegex, validateObjectId } from "../utils/helper/helper.functions";

const addBrand = async (brandData: CreateBrandDto) => {
    const existingBrand = await brandModel.findOne({
        brandName: { $regex: new RegExp(`^${escapeRegex(brandData.brandName)}$`, "i") },
    });
    if (existingBrand) throw new AppError("Brand with this name already exists", StatusCode.CONFLICT);

    return brandModel.create(brandData);
};

const getAllBrand = async (isAdminUser = false) => {
    const query = isAdminUser ? {} : { isActive: true };
    return brandModel.find(query);
};

const getBrandById = async (_id: string, isAdminUser = false) => {
    validateObjectId(_id, "brand ID");
    const query: Record<string, unknown> = { _id };
    if (!isAdminUser) query.isActive = true;
    return brandModel.findOne(query);
};

const updateBrand = async (_id: string, updateData: Partial<CreateBrandDto>) => {
    validateObjectId(_id, "brand ID");

    if (updateData.brandName) {
        const existingBrand = await brandModel.findOne({
            brandName: { $regex: new RegExp(`^${escapeRegex(updateData.brandName)}$`, "i") },
            _id: { $ne: _id },
        });
        if (existingBrand) throw new AppError("Brand with this name already exists", StatusCode.CONFLICT);
    }

    const updatedBrand = await brandModel.findByIdAndUpdate(_id, updateData, {
        returnDocument: "after",
        runValidators: true,
    });
    if (!updatedBrand) throw new AppError(MESSAGES.BRAND_NOT_FOUND, StatusCode.NOT_FOUND);
    return updatedBrand;
};

const deleteBrand = async (_id: string) => {
    validateObjectId(_id, "brand ID");
    const deletedBrand = await brandModel.findByIdAndDelete(_id);
    if (!deletedBrand) throw new AppError(MESSAGES.BRAND_NOT_FOUND, StatusCode.NOT_FOUND);
    return deletedBrand;
};

export default {
    addBrand,
    getAllBrand,
    getBrandById,
    updateBrand,
    deleteBrand,
};
