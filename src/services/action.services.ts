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
    if (!_id) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);
    
    const updatedAction = await actionModel.findByIdAndUpdate(_id, updateData, { new: true });
    if (!updatedAction) throw new Error(MESSAGES.ACTION_NOT_FOUND);
    
    return updatedAction;
}

const deleteAction = async (_id: string) => {
    if (!_id) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);
    
    const deletedAction = await actionModel.findByIdAndDelete(_id);
    if (!deletedAction) throw new Error(MESSAGES.ACTION_NOT_FOUND);
    
    return deletedAction;
}

export default {
    addAction,
    getAllAction,
    getActionById,
    updateAction,
    deleteAction
}

