import { StatusCode } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import colorModel from "../models/color.model";
import { CreateColorDto } from "../utils/dtos/dtos/color.dto";
import { MESSAGES } from "../utils/helper/constants/messages";

const addColor = async (colorData: CreateColorDto) => {
    const existingColor = await colorModel.findOne({ productColorName: { $regex: new RegExp(`^${colorData.productColorName}$`, 'i') } });
    if (existingColor) throw new AppError('Color with this name already exists', StatusCode.BAD_REQUEST);

    const newColor = await colorModel.create(colorData);
    return newColor;
}

const getAllColor = async () => {
    const allColors = await colorModel.find();
    return allColors;
}

const getColorById = async (_id: string) => {
    const colorById = await colorModel.findById(_id);
    return colorById;
}

const updateColor = async (_id: string, updateData: Partial<CreateColorDto>) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    if (updateData.productColorName) {
        const existingColor = await colorModel.findOne({ 
            productColorName: { $regex: new RegExp(`^${updateData.productColorName}$`, 'i') }, 
            _id: { $ne: _id } 
        });
        if (existingColor) throw new AppError('Color with this name already exists', StatusCode.BAD_REQUEST);
    }

    const updatedColor = await colorModel.findByIdAndUpdate(_id, updateData, { returnDocument: 'after' });
    if (!updatedColor) throw new AppError(MESSAGES.COLOR_NOT_FOUND, StatusCode.NOT_FOUND);
    
    return updatedColor;
}

const deleteColor = async (_id: string) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    const deletedColor = await colorModel.findByIdAndDelete(_id);
    if (!deletedColor) throw new AppError(MESSAGES.COLOR_NOT_FOUND, StatusCode.NOT_FOUND);
    
    return deletedColor;
}

export default {
    addColor,
    getAllColor,
    getColorById,
    updateColor,
    deleteColor
}

