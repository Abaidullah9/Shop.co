import { Request, Response } from "express";
import catchAsync from "../utils/helper/catchAsync";
import { CreateSizeDto } from "../utils/dtos/dtos/size.dto";
import sizeServices from "../services/size.services";
import { MESSAGES } from "../utils/helper/constants/messages";
import { StatusCode } from "../utils/helper/constants/enum";
import roleModel from "../models/role.model";

const addSize = catchAsync(async (req: Request, res: Response) => {
    const body: CreateSizeDto = req.body;
    const result = await sizeServices.addSize(body);
    res.status(StatusCode.CREATED).json({ success: true, message: MESSAGES.SIZE_ADDED_SUCCESSFULLY, data: result });
});

const getAllSize = catchAsync(async (req: Request, res: Response) => {
    let isAdminUser = false;
    if (req.user) {
        const role = await roleModel.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin") isAdminUser = true;
    }
    const allSizes = await sizeServices.getAllSize(isAdminUser);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ALL_SIZES_FETCHED_SUCCESSFULLY, data: allSizes });
});

const getSizeById = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    let isAdminUser = false;
    if (req.user) {
        const role = await roleModel.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin") isAdminUser = true;
    }
    const sizeById = await sizeServices.getSizeById(_id as string, isAdminUser);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.SIZE_FETCHED_SUCCESSFULLY, data: sizeById });
});

const updateSize = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const updateData = req.body;
    const updatedSize = await sizeServices.updateSize(_id as string, updateData);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.SIZE_UPDATED_SUCCESSFULLY, data: updatedSize });
});

const deleteSize = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const deletedSize = await sizeServices.deleteSize(_id as string);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.SIZE_DELETED_SUCCESSFULLY, data: deletedSize });
});

const updateStatus = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const { status } = req.body;
    const updatedSize = await sizeServices.updateStatus(_id as string, status);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.SIZE_STATUS_UPDATED_SUCCESSFULLY, data: updatedSize });
});

export default {
    addSize,
    getAllSize,
    getSizeById,
    updateSize,
    deleteSize,
    updateStatus
}

