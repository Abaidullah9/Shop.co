import { Request, Response } from "express";
import catchAsync from "../utils/helper/catchAsync";
import { CreateBrandDto } from "../utils/dtos/brand.dto";
import brandServices from "../services/brand.services";
import { MESSAGES } from "../utils/helper/constants/messages";
import { StatusCode } from "../utils/helper/constants/enum";

const addBrand = catchAsync(async (req: Request, res: Response) => {
    const body: CreateBrandDto = req.body;
    const result = await brandServices.addBrand(body);
    res.status(StatusCode.CREATED).json({ success: true, message: MESSAGES.BRAND_ADDED_SUCCESSFULLY, data: result });
});

const getAllBrand = catchAsync(async (req: Request, res: Response) => {
    const result = await brandServices.getAllBrand(Boolean(req.isAdmin));
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ALL_BRANDS_FETCHED_SUCCESSFULLY, data: result });
});

const getBrandById = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const result = await brandServices.getBrandById(_id as string, Boolean(req.isAdmin));
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.BRAND_FETCHED_SUCCESSFULLY, data: result });
});

const updateBrand = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const result = await brandServices.updateBrand(_id as string, req.body);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.BRAND_UPDATED_SUCCESSFULLY, data: result });
});

const deleteBrand = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const result = await brandServices.deleteBrand(_id as string);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.BRAND_DELETED_SUCCESSFULLY, data: result });
});

export default {
    addBrand,
    getAllBrand,
    getBrandById,
    updateBrand,
    deleteBrand,
};
