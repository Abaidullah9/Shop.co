import { StatusCode } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import shippingAddressModel from "../models/shippingAddress.model";
import { CreateShippingAddressDto } from "../utils/dtos/dtos/shippingAddress.dto";
import { MESSAGES } from "../utils/helper/constants/messages";

const addShippingAddress = async (shippingAddressData: CreateShippingAddressDto) => {
    if (shippingAddressData.isDefault === true && shippingAddressData.userId) {
        await shippingAddressModel.updateMany({ userId: shippingAddressData.userId }, { isDefault: false });
    }
    const shippingAddress = await shippingAddressModel.create(shippingAddressData);
    return shippingAddress;
}

const getAllShippingAddress = async (userId?: string) => {
    const query = userId ? { userId } : {};
    const allShippingAddresses = await shippingAddressModel.find(query);
    return allShippingAddresses;
}

const getShippingAddressById = async (_id: string, userId?: string) => {
    const address = await shippingAddressModel.findById(_id);
    if (!address) return null;
    if (userId && address.userId?.toString() !== userId) throw new AppError(MESSAGES.SHIPPINGADDRESS_NOT_FOUND, StatusCode.NOT_FOUND);
    return address;
}

const updateShippingAddress = async (_id: string, updateData: Partial<CreateShippingAddressDto>, userId?: string) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    const address = await shippingAddressModel.findById(_id);
    if (!address) throw new AppError(MESSAGES.SHIPPINGADDRESS_NOT_FOUND, StatusCode.NOT_FOUND);
    if (userId && address.userId?.toString() !== userId) throw new AppError(MESSAGES.SHIPPINGADDRESS_NOT_FOUND, StatusCode.NOT_FOUND);

    if (updateData.isDefault === true) {
        await shippingAddressModel.updateMany({ userId: address.userId }, { isDefault: false });
    }

    const updatedShippingAddress = await shippingAddressModel.findByIdAndUpdate(_id, updateData, { returnDocument: 'after' });
    return updatedShippingAddress;
}

const deleteShippingAddress = async (_id: string, userId?: string) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    const address = await shippingAddressModel.findById(_id);
    if (!address) throw new AppError(MESSAGES.SHIPPINGADDRESS_NOT_FOUND, StatusCode.NOT_FOUND);
    if (userId && address.userId?.toString() !== userId) throw new AppError(MESSAGES.SHIPPINGADDRESS_NOT_FOUND, StatusCode.NOT_FOUND);
    
    const deletedAddress = await shippingAddressModel.findByIdAndDelete(_id);
    return deletedAddress;
}

const setDefaultAddress = async (_id: string, userId: string) => {
    if (!_id || !userId) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    await shippingAddressModel.updateMany({ userId }, { isDefault: false });
    
    const updatedAddress = await shippingAddressModel.findByIdAndUpdate(_id, { isDefault: true }, { returnDocument: 'after' });
    if (!updatedAddress) throw new AppError(MESSAGES.SHIPPINGADDRESS_NOT_FOUND, StatusCode.NOT_FOUND);
    
    return updatedAddress;
}

export default {
    addShippingAddress,
    getAllShippingAddress,
    getShippingAddressById,
    updateShippingAddress,
    deleteShippingAddress,
    setDefaultAddress
}

