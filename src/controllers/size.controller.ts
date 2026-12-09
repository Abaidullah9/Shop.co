import { Request, Response } from "express";
import catchAsync from "../utils/helper/catchAsync";
import { CreateSizeDto } from "../utils/dtos/size.dto";
import sizeServices from "../services/size.services";
import { MESSAGES } from "../utils/helper/constants/messages";
import { StatusCode } from "../utils/helper/constants/enum";

const addSize = catchAsync(async (req: Request, res: Response) => {
    const body: CreateSizeDto = req.body;
    const result = await sizeServices.addSize(body);
    res.status(StatusCode.CREATED).json({ success: true, message: MESSAGES.SIZE_ADDED_SUCCESSFULLY, data: result });
});

const getAllSize = catchAsync(async (req: Request, res: Response) => {
    const allSizes = await sizeServices.getAllSize(Boolean(req.isAdmin));
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ALL_SIZES_FETCHED_SUCCESSFULLY, data: allSizes });
});

const getSizeById = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const sizeById = await sizeServices.getSizeById(_id as string, Boolean(req.isAdmin));
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.SIZE_FETCHED_SUCCESSFULLY, data: sizeById });
});

const updateSize = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const updatedSize = await sizeServices.updateSize(_id as string, req.body);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.SIZE_UPDATED_SUCCESSFULLY, data: updatedSize });
});

const deleteSize = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const deletedSize = await sizeServices.deleteSize(_id as string);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.SIZE_DELETED_SUCCESSFULLY, data: deletedSize });
});

const updateStatus = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const status = (req.body.status ?? req.body.isActive) as boolean;
    const updatedSize = await sizeServices.updateStatus(_id as string, status);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.SIZE_STATUS_UPDATED_SUCCESSFULLY, data: updatedSize });
});

export default {
    addSize,
    getAllSize,
    getSizeById,
    updateSize,
    deleteSize,
    updateStatus,
};
