import { StatusCode } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import sizeModel from "../models/size.model";
import { CreateSizeDto } from "../utils/dtos/dtos/size.dto";
import { MESSAGES } from "../utils/helper/constants/messages";
const addSize = async(sizeData : CreateSizeDto ) =>{
    const {sizeName, displayOrder} = sizeData;
    if(!sizeName) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    const size = await sizeModel.findOne({sizeName});
    if(size) throw new AppError(MESSAGES.SIZE_ALREADY_EXISTS, StatusCode.BAD_REQUEST);
    const newSize = await sizeModel.create({sizeName, displayOrder});
    return newSize;
}
const getAllSize = async(isAdminUser: boolean = false)=>{
    const query = isAdminUser ? {} : { sizeStatus: true };
    const allSizes = await sizeModel.find(query);
    return allSizes;
}
const getSizeById = async(_id : string, isAdminUser: boolean = false)=>{
    const query: any = { _id };
    if (!isAdminUser) query.sizeStatus = true;
    const sizeId = await sizeModel.findOne(query);
    return sizeId;
}
const updateSize = async(_id : string, updateData : Partial<CreateSizeDto>)=>{
    if (!_id )throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    if(!updateData || Object.keys(updateData).length === 0){
        throw new AppError(MESSAGES.SIZE_MISSING, StatusCode.BAD_REQUEST)
    }
    const updatedSize = await sizeModel.findByIdAndUpdate(_id, updateData, {new : true});
    return updatedSize;
}
const deleteSize = async (_id : string)=>{
     if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    const deletedSize = await sizeModel.findByIdAndDelete(_id);
    if (!deletedSize) throw new AppError(MESSAGES.SIZE_NOT_FOUND, StatusCode.NOT_FOUND);
    return deletedSize;
}
const updateStatus = async (_id: string, sizeStatus: boolean) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    const updatedSize = await sizeModel.findByIdAndUpdate(_id, { sizeStatus }, { returnDocument: 'after' });
    if (!updatedSize) throw new AppError(MESSAGES.SIZE_NOT_FOUND, StatusCode.NOT_FOUND);
    
    return updatedSize;
}
export default {
    addSize,
    getAllSize,
    getSizeById,
    updateSize,
    deleteSize,
    updateStatus
}
