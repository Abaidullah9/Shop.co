import { StatusCode } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import actionModel from "../models/action.model";
import { CreateActionDto } from "../utils/dtos/dtos/action.dto";
import { MESSAGES } from "../utils/helper/constants/messages";

const addAction = async (actionData: CreateActionDto) => {
    const newAction = await actionModel.create(actionData);
    return newAction;
}

const getAllAction = async () => {
    const allActions = await actionModel.find();
    return allActions;
}

const getActionById = async (_id: string) => {
    const actionById = await actionModel.findById(_id);
    return actionById;
}

const updateAction = async (_id: string, updateData: Partial<CreateActionDto>) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    const updatedAction = await actionModel.findByIdAndUpdate(_id, updateData, { returnDocument: 'after' });
    if (!updatedAction) throw new AppError(MESSAGES.ACTION_NOT_FOUND, StatusCode.NOT_FOUND);
    
    return updatedAction;
}

const deleteAction = async (_id: string) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    const deletedAction = await actionModel.findByIdAndDelete(_id);
    if (!deletedAction) throw new AppError(MESSAGES.ACTION_NOT_FOUND, StatusCode.NOT_FOUND);
    
    return deletedAction;
}

export default {
    addAction,
    getAllAction,
    getActionById,
    updateAction,
    deleteAction
}

