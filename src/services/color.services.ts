import { StatusCode } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import colorModel from "../models/color.model";
import { CreateColorDto } from "../utils/dtos/color.dto";
import { MESSAGES } from "../utils/helper/constants/messages";
import { escapeRegex, validateObjectId } from "../utils/helper/helper.functions";

const addColor = async (colorData: CreateColorDto) => {
    const existingColor = await colorModel.findOne({
        productColorName: { $regex: new RegExp(`^${escapeRegex(colorData.productColorName)}$`, "i") },
    });
    if (existingColor) throw new AppError("Color with this name already exists", StatusCode.CONFLICT);

    return colorModel.create(colorData);
};

const getAllColor = async () => {
    return colorModel.find();
};

const getColorById = async (_id: string) => {
    validateObjectId(_id, "color ID");
    return colorModel.findById(_id);
};

const updateColor = async (_id: string, updateData: Partial<CreateColorDto>) => {
    validateObjectId(_id, "color ID");

    if (updateData.productColorName) {
        const existingColor = await colorModel.findOne({
            productColorName: { $regex: new RegExp(`^${escapeRegex(updateData.productColorName)}$`, "i") },
            _id: { $ne: _id },
        });
        if (existingColor) throw new AppError("Color with this name already exists", StatusCode.CONFLICT);
    }

    const updatedColor = await colorModel.findByIdAndUpdate(_id, updateData, {
        returnDocument: "after",
        runValidators: true,
    });
    if (!updatedColor) throw new AppError(MESSAGES.COLOR_NOT_FOUND, StatusCode.NOT_FOUND);
    return updatedColor;
};

const deleteColor = async (_id: string) => {
    validateObjectId(_id, "color ID");
    const deletedColor = await colorModel.findByIdAndDelete(_id);
    if (!deletedColor) throw new AppError(MESSAGES.COLOR_NOT_FOUND, StatusCode.NOT_FOUND);
    return deletedColor;
};

export default {
    addColor,
    getAllColor,
    getColorById,
    updateColor,
    deleteColor,
};
