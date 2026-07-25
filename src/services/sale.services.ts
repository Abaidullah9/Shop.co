import { StatusCode } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import saleModel from "../models/sale.model";
import { CreateSaleDto } from "../utils/dtos/dtos/sale.dto";
import { MESSAGES } from "../utils/helper/constants/messages";
import { DiscountType } from "../utils/helper/constants/enum";



const addSale = async (saleData: CreateSaleDto) => {
    if (saleData.discountValue <= 0) throw new AppError(MESSAGES.DISCOUNT_GREATER_THAN_ZERO, StatusCode.BAD_REQUEST);
    if (saleData.discountType === DiscountType.PERCENTAGE && saleData.discountValue > 100) throw new AppError(MESSAGES.PERCENTAGE_DISCOUNT_EXCEED, StatusCode.BAD_REQUEST);
    if (new Date(saleData.startDate) >= new Date(saleData.endDate)) throw new AppError(MESSAGES.END_DATE_AFTER_START_DATE, StatusCode.BAD_REQUEST);

    const sale = await saleModel.create(saleData);
    return sale;
}

const getAllSale = async (isAdminUser: boolean = false) => {
    const query: any = {};
    if (!isAdminUser) {
        const now = new Date();
        query.isActive = true;
        query.startDate = { $lte: now };
        query.endDate = { $gt: now };
    }
    const allSales = await saleModel.find(query);
    return allSales;
}

const getSaleById = async (_id: string, isAdminUser: boolean = false) => {
    const query: any = { _id };
    if (!isAdminUser) {
        const now = new Date();
        query.isActive = true;
        query.startDate = { $lte: now };
        query.endDate = { $gt: now };
    }
    const saleId = await saleModel.findOne(query);
    return saleId;
}

const updateSale = async (_id: string, updateData: Partial<CreateSaleDto>) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    if (updateData.discountValue !== undefined && updateData.discountValue <= 0) throw new AppError(MESSAGES.DISCOUNT_GREATER_THAN_ZERO, StatusCode.BAD_REQUEST);
    if (updateData.discountType === DiscountType.PERCENTAGE && updateData.discountValue !== undefined && updateData.discountValue > 100) throw new AppError(MESSAGES.PERCENTAGE_DISCOUNT_EXCEED, StatusCode.BAD_REQUEST);
    if (updateData.startDate && updateData.endDate) {
        if (new Date(updateData.startDate) >= new Date(updateData.endDate)) throw new AppError(MESSAGES.END_DATE_AFTER_START_DATE, StatusCode.BAD_REQUEST);
    }

    const updatedSale = await saleModel.findByIdAndUpdate(_id, updateData, { returnDocument: 'after' });
    if (!updatedSale) throw new AppError(MESSAGES.SALE_NOT_FOUND, StatusCode.NOT_FOUND);
    
    return updatedSale;
}

const deleteSale = async (_id: string) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    const saleId = await saleModel.findByIdAndDelete(_id);
    if (!saleId) throw new AppError(MESSAGES.SALE_NOT_FOUND, StatusCode.NOT_FOUND);
    
    return saleId;
}

const updateStatus = async (_id: string, isActive: boolean) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    const updatedSale = await saleModel.findByIdAndUpdate(_id, { isActive }, { returnDocument: 'after' });
    if (!updatedSale) throw new AppError(MESSAGES.SALE_NOT_FOUND, StatusCode.NOT_FOUND);
    
    return updatedSale;
}

export default {
    addSale,
    getAllSale,
    getSaleById,
    updateSale,
    deleteSale,
    updateStatus
}

