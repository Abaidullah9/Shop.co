import { StatusCode } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import sizeModel from "../models/size.model";
import { CreateSizeDto } from "../utils/dtos/size.dto";
import { MESSAGES } from "../utils/helper/constants/messages";
import { validateObjectId } from "../utils/helper/helper.functions";

const addSize = async (sizeData: CreateSizeDto) => {
    const { sizeName, displayOrder } = sizeData;
    if (!sizeName) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    const size = await sizeModel.findOne({ sizeName });
    if (size) throw new AppError(MESSAGES.SIZE_ALREADY_EXISTS, StatusCode.CONFLICT);
    return sizeModel.create({ sizeName, displayOrder });
};

const getAllSize = async (isAdminUser = false) => {
    const query = isAdminUser ? {} : { sizeStatus: true };
    return sizeModel.find(query).sort({ displayOrder: 1 });
};

const getSizeById = async (_id: string, isAdminUser = false) => {
    validateObjectId(_id, "size ID");
    const query: Record<string, unknown> = { _id };
    if (!isAdminUser) query.sizeStatus = true;
    return sizeModel.findOne(query);
};

const updateSize = async (_id: string, updateData: Partial<CreateSizeDto>) => {
    validateObjectId(_id, "size ID");
    if (!updateData || Object.keys(updateData).length === 0) {
        throw new AppError(MESSAGES.SIZE_MISSING, StatusCode.BAD_REQUEST);
    }
    const updatedSize = await sizeModel.findByIdAndUpdate(_id, updateData, {
        returnDocument: "after",
        runValidators: true,
    });
    if (!updatedSize) throw new AppError(MESSAGES.SIZE_NOT_FOUND, StatusCode.NOT_FOUND);
    return updatedSize;
};

const deleteSize = async (_id: string) => {
    validateObjectId(_id, "size ID");
    const deletedSize = await sizeModel.findByIdAndDelete(_id);
    if (!deletedSize) throw new AppError(MESSAGES.SIZE_NOT_FOUND, StatusCode.NOT_FOUND);
    return deletedSize;
};

const updateStatus = async (_id: string, sizeStatus: boolean) => {
    validateObjectId(_id, "size ID");
    const updatedSize = await sizeModel.findByIdAndUpdate(
        _id,
        { sizeStatus },
        { returnDocument: "after", runValidators: true }
    );
    if (!updatedSize) throw new AppError(MESSAGES.SIZE_NOT_FOUND, StatusCode.NOT_FOUND);
    return updatedSize;
};

export default {
    addSize,
    getAllSize,
    getSizeById,
    updateSize,
    deleteSize,
    updateStatus,
};
