import { StatusCode } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import brandModel from "../models/brand.model";
import { CreateBrandDto } from "../utils/dtos/dtos/brand.dto";
import { MESSAGES } from "../utils/helper/constants/messages";

const addBrand = async (brandData: CreateBrandDto) => {
    const newBrand = await brandModel.create(brandData);
    return newBrand;
}

const getAllBrand = async (isAdminUser: boolean = false) => {
    const query = isAdminUser ? {} : { isActive: true };
    const allBrands = await brandModel.find(query);
    return allBrands;
}

const getBrandById = async (_id: string, isAdminUser: boolean = false) => {
    const query: any = { _id };
    if (!isAdminUser) query.isActive = true;
    const brandById = await brandModel.findOne(query);
    return brandById;
}

const updateBrand = async (_id: string, updateData: Partial<CreateBrandDto>) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    const updatedBrand = await brandModel.findByIdAndUpdate(_id, updateData, { new: true });
    if (!updatedBrand) throw new AppError(MESSAGES.BRAND_NOT_FOUND, StatusCode.NOT_FOUND);
    
    return updatedBrand;
}

const deleteBrand = async (_id: string) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    const deletedBrand = await brandModel.findByIdAndDelete(_id);
    if (!deletedBrand) throw new AppError(MESSAGES.BRAND_NOT_FOUND, StatusCode.NOT_FOUND);
    
    return deletedBrand;
}

export default {
    addBrand,
    getAllBrand,
    getBrandById,
    updateBrand,
    deleteBrand
}

