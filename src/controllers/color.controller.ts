import { Request, Response } from "express";
import catchAsync from "../utils/helper/catchAsync";
import { CreateColorDto } from "../utils/dtos/dtos/color.dto";
import colorServices from "../services/color.services";
import { MESSAGES } from "../utils/helper/constants/messages";
import { StatusCode } from "../utils/helper/constants/enum";

const addColor = catchAsync(async (req: Request, res: Response) => {
    const body: CreateColorDto = req.body;
    const addedColor = await colorServices.addColor(body);
    res.status(StatusCode.CREATED).json({ success: true, message: MESSAGES.COLOR_ADDED_SUCCESSFULLY, data: addedColor });
});

const getAllColor = catchAsync(async (req: Request, res: Response) => {
    const allColors = await colorServices.getAllColor();
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ALL_COLORS_FETCHED_SUCCESSFULLY, data: allColors });
});

const getColorById = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const colorById = await colorServices.getColorById(_id as string);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.COLOR_FETCHED_SUCCESSFULLY, data: colorById });
});

const updateColor = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const updateData = req.body;
    const updatedColor = await colorServices.updateColor(_id as string, updateData);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.COLOR_UPDATED_SUCCESSFULLY, data: updatedColor });
});

const deleteColor = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const deletedColor = await colorServices.deleteColor(_id as string);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.COLOR_DELETED_SUCCESSFULLY, data: deletedColor });
});

export default {
    addColor,
    getAllColor,
    getColorById,
    updateColor,
    deleteColor
}

