import { StatusCode } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import brandModel from "../models/brand.model";
import { CreateBrandDto } from "../utils/dtos/dtos/brand.dto";
import { MESSAGES } from "../utils/helper/constants/messages";

const addBrand = async (brandData: CreateBrandDto) => {
    const existingBrand = await brandModel.findOne({ brandName: { $regex: new RegExp(`^${brandData.brandName}$`, 'i') } });
    if (existingBrand) throw new AppError('Brand with this name already exists', StatusCode.BAD_REQUEST);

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
    
    if (updateData.brandName) {
        const existingBrand = await brandModel.findOne({ 
            brandName: { $regex: new RegExp(`^${updateData.brandName}$`, 'i') }, 
            _id: { $ne: _id } 
        });
        if (existingBrand) throw new AppError('Brand with this name already exists', StatusCode.BAD_REQUEST);
    }

    const updatedBrand = await brandModel.findByIdAndUpdate(_id, updateData, { returnDocument: 'after' });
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

