import { StatusCode } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import shippingAddressModel from "../models/shippingAddress.model";
import { CreateShippingAddressDto } from "../utils/dtos/shippingAddress.dto";
import { MESSAGES } from "../utils/helper/constants/messages";
import { validateObjectId } from "../utils/helper/helper.functions";

const addShippingAddress = async (shippingAddressData: CreateShippingAddressDto) => {
    if (shippingAddressData.isDefault === true && shippingAddressData.userId) {
        await shippingAddressModel.updateMany({ userId: shippingAddressData.userId }, { isDefault: false });
    }
    return shippingAddressModel.create(shippingAddressData);
};

const getAllShippingAddress = async (userId?: string) => {
    const query = userId ? { userId } : {};
    return shippingAddressModel.find(query).sort({ isDefault: -1, createdAt: -1 });
};

const getShippingAddressById = async (_id: string, userId?: string) => {
    validateObjectId(_id, "shipping address ID");
    const address = await shippingAddressModel.findById(_id);
    if (!address) return null;
    if (userId && address.userId?.toString() !== userId) {
        throw new AppError(MESSAGES.SHIPPINGADDRESS_NOT_FOUND, StatusCode.NOT_FOUND);
    }
    return address;
};

const updateShippingAddress = async (
    _id: string,
    updateData: Partial<CreateShippingAddressDto>,
    userId?: string
) => {
    validateObjectId(_id, "shipping address ID");

    const address = await shippingAddressModel.findById(_id);
    if (!address) throw new AppError(MESSAGES.SHIPPINGADDRESS_NOT_FOUND, StatusCode.NOT_FOUND);
    if (userId && address.userId?.toString() !== userId) {
        throw new AppError(MESSAGES.SHIPPINGADDRESS_NOT_FOUND, StatusCode.NOT_FOUND);
    }

    // Prevent mass assignment of ownership
    const { userId: _ignoredUserId, ...safeUpdate } = updateData;

    if (safeUpdate.isDefault === true) {
        await shippingAddressModel.updateMany({ userId: address.userId }, { isDefault: false });
    }

    return shippingAddressModel.findByIdAndUpdate(_id, safeUpdate, {
        returnDocument: "after",
        runValidators: true,
    });
};

const deleteShippingAddress = async (_id: string, userId?: string) => {
    validateObjectId(_id, "shipping address ID");

    const address = await shippingAddressModel.findById(_id);
    if (!address) throw new AppError(MESSAGES.SHIPPINGADDRESS_NOT_FOUND, StatusCode.NOT_FOUND);
    if (userId && address.userId?.toString() !== userId) {
        throw new AppError(MESSAGES.SHIPPINGADDRESS_NOT_FOUND, StatusCode.NOT_FOUND);
    }

    return shippingAddressModel.findByIdAndDelete(_id);
};

const setDefaultAddress = async (_id: string, userId: string) => {
    validateObjectId(_id, "shipping address ID");
    if (!userId) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);

    // Verify ownership BEFORE mutating any user addresses (fixes IDOR)
    const target = await shippingAddressModel.findOne({ _id, userId });
    if (!target) {
        throw new AppError(MESSAGES.SHIPPINGADDRESS_NOT_FOUND, StatusCode.NOT_FOUND);
    }

    await shippingAddressModel.updateMany({ userId, _id: { $ne: target._id } }, { isDefault: false });

    const updatedAddress = await shippingAddressModel.findOneAndUpdate(
        { _id: target._id, userId },
        { isDefault: true },
        { returnDocument: "after" }
    );
    if (!updatedAddress) {
        throw new AppError(MESSAGES.SHIPPINGADDRESS_NOT_FOUND, StatusCode.NOT_FOUND);
    }

    return updatedAddress;
};

export default {
    addShippingAddress,
    getAllShippingAddress,
    getShippingAddressById,
    updateShippingAddress,
    deleteShippingAddress,
    setDefaultAddress,
};
