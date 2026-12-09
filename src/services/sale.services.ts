import { StatusCode, DiscountType } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import saleModel from "../models/sale.model";
import { CreateSaleDto } from "../utils/dtos/sale.dto";
import { MESSAGES } from "../utils/helper/constants/messages";
import { validateObjectId } from "../utils/helper/helper.functions";

const addSale = async (saleData: CreateSaleDto) => {
    if (saleData.discountValue <= 0) {
        throw new AppError(MESSAGES.DISCOUNT_GREATER_THAN_ZERO, StatusCode.BAD_REQUEST);
    }
    if (saleData.discountType === DiscountType.PERCENTAGE && saleData.discountValue > 100) {
        throw new AppError(MESSAGES.PERCENTAGE_DISCOUNT_EXCEED, StatusCode.BAD_REQUEST);
    }
    if (new Date(saleData.startDate) >= new Date(saleData.endDate)) {
        throw new AppError(MESSAGES.END_DATE_AFTER_START_DATE, StatusCode.BAD_REQUEST);
    }

    return saleModel.create(saleData);
};

const getAllSale = async (isAdminUser = false) => {
    const query: Record<string, unknown> = {};
    if (!isAdminUser) {
        const now = new Date();
        query.isActive = true;
        query.startDate = { $lte: now };
        query.endDate = { $gt: now };
    }
    return saleModel.find(query).sort({ createdAt: -1 });
};

const getSaleById = async (_id: string, isAdminUser = false) => {
    validateObjectId(_id, "sale ID");
    const query: Record<string, unknown> = { _id };
    if (!isAdminUser) {
        const now = new Date();
        query.isActive = true;
        query.startDate = { $lte: now };
        query.endDate = { $gt: now };
    }
    return saleModel.findOne(query);
};

const updateSale = async (_id: string, updateData: Partial<CreateSaleDto>) => {
    validateObjectId(_id, "sale ID");

    const existing = await saleModel.findById(_id);
    if (!existing) throw new AppError(MESSAGES.SALE_NOT_FOUND, StatusCode.NOT_FOUND);

    // Cross-field validation on merged values to prevent partial-update bypass
    const nextType = updateData.discountType ?? existing.discountType;
    const nextValue = updateData.discountValue ?? existing.discountValue;
    const nextStart = updateData.startDate ? new Date(updateData.startDate) : existing.startDate;
    const nextEnd = updateData.endDate ? new Date(updateData.endDate) : existing.endDate;

    if (nextValue <= 0) {
        throw new AppError(MESSAGES.DISCOUNT_GREATER_THAN_ZERO, StatusCode.BAD_REQUEST);
    }
    if (nextType === DiscountType.PERCENTAGE && nextValue > 100) {
        throw new AppError(MESSAGES.PERCENTAGE_DISCOUNT_EXCEED, StatusCode.BAD_REQUEST);
    }
    if (nextStart >= nextEnd) {
        throw new AppError(MESSAGES.END_DATE_AFTER_START_DATE, StatusCode.BAD_REQUEST);
    }

    const updatedSale = await saleModel.findByIdAndUpdate(_id, updateData, {
        returnDocument: "after",
        runValidators: true,
    });
    if (!updatedSale) throw new AppError(MESSAGES.SALE_NOT_FOUND, StatusCode.NOT_FOUND);
    return updatedSale;
};

const deleteSale = async (_id: string) => {
    validateObjectId(_id, "sale ID");
    const saleId = await saleModel.findByIdAndDelete(_id);
    if (!saleId) throw new AppError(MESSAGES.SALE_NOT_FOUND, StatusCode.NOT_FOUND);
    return saleId;
};

const updateStatus = async (_id: string, isActive: boolean) => {
    validateObjectId(_id, "sale ID");
    const updatedSale = await saleModel.findByIdAndUpdate(
        _id,
        { isActive },
        { returnDocument: "after", runValidators: true }
    );
    if (!updatedSale) throw new AppError(MESSAGES.SALE_NOT_FOUND, StatusCode.NOT_FOUND);
    return updatedSale;
};

export default {
    addSale,
    getAllSale,
    getSaleById,
    updateSale,
    deleteSale,
    updateStatus,
};
