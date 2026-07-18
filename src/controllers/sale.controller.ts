import { Request, Response } from "express";
import catchAsync from "../utils/helper/catchAsync";
import { CreateSaleDto } from "../utils/dtos/dtos/sale.dto";
import saleServices from "../services/sale.services";
import { MESSAGES } from "../utils/helper/constants/messages";
import { StatusCode } from "../utils/helper/constants/enum";
import roleModel from "../models/role.model";

const addSale = catchAsync(async (req: Request, res: Response) => {
    const body: CreateSaleDto = req.body;
    const saleData = await saleServices.addSale(body);
    res.status(StatusCode.CREATED).json({ success: true, message: MESSAGES.SALE_ADDED_SUCCESSFULLY, data: saleData });
});

const getAllSale = catchAsync(async (req: Request, res: Response) => {
    let isAdminUser = false;
    if (req.user) {
        const role = await roleModel.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin") isAdminUser = true;
    }
    const allSales = await saleServices.getAllSale(isAdminUser);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ALL_SALES_FETCHED_SUCCESSFULLY, data: allSales });
});

const getSaleById = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    let isAdminUser = false;
    if (req.user) {
        const role = await roleModel.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin") isAdminUser = true;
    }
    const saleById = await saleServices.getSaleById(_id as string, isAdminUser);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.SALE_FETCHED_SUCCESSFULLY, data: saleById });
});

const updateSale = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const updateData = req.body;
    const updatedSale = await saleServices.updateSale(_id as string, updateData);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.SALE_UPDATED_SUCCESSFULLY, data: updatedSale });
});

const deleteSale = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const deletedSale = await saleServices.deleteSale(_id as string);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.SALE_DELETED_SUCCESSFULLY, data: deletedSale });
});

const updateStatus = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const { status } = req.body;
    const updatedSale = await saleServices.updateStatus(_id as string, status);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.SALE_STATUS_UPDATED_SUCCESSFULLY, data: updatedSale });
});

export default {
    addSale,
    getAllSale,
    getSaleById,
    updateSale,
    deleteSale,
    updateStatus
}

