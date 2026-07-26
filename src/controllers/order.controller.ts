import { Request, Response } from "express";
import catchAsync from "../utils/helper/catchAsync";
import { CreateOrderDto } from "../utils/dtos/dtos/order.dto";
import orderServices from "../services/order.services";
import { MESSAGES } from "../utils/helper/constants/messages";
import { StatusCode } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import roleModel from "../models/role.model";

const addOrder = catchAsync(async (req: Request, res: Response) => {
    const orderData: CreateOrderDto = req.body;

    const userId = req.user?._id;
    const uuid = req.cookies?.guestUuid;

    const addedOrder = await orderServices.addOrder(userId?.toString(), uuid as string, orderData);
    res.status(StatusCode.CREATED).json({ success: true, message: MESSAGES.ORDER_ADDED_SUCCESSFULLY, data: addedOrder });
});

const getAllOrder = catchAsync(async (req: Request, res: Response) => {
    const allOrders = await orderServices.getAllOrder(req.query as { page?: string; limit?: string; sort?: string });
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ALL_ORDERS_FETCHED_SUCCESSFULLY, data: allOrders });
});

const getOrderById = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const userId = req.user?._id?.toString();
    const uuid = req.cookies?.guestUuid;
    let isAdminUser = false;
    if (req.user) {
        const role = await roleModel.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin") {
            isAdminUser = true;
        }
    }
    const orderById = await orderServices.getOrderById(_id as string, isAdminUser, userId, uuid);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ORDER_FETCHED_SUCCESSFULLY, data: orderById });
});

const bulkUpdateStatus = catchAsync(async (req: Request, res: Response) => {
    const { orderIds, toStatus } = req.body;
    if (!orderIds || !Array.isArray(orderIds) || !toStatus) {
        return res.status(StatusCode.BAD_REQUEST).json({ success: false, message: "orderIds array and toStatus are required" });
    }
    const result = await orderServices.bulkUpdateStatus(orderIds, toStatus);
    res.status(StatusCode.OK).json({ success: true, message: `Successfully updated ${result.modifiedCount} orders`, data: result });
});

const getMyOrders = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user?._id;
    if (!userId) return res.status(StatusCode.UNAUTHORIZED).json({ success: false, message: "Not authenticated" });
    const orders = await orderServices.getMyOrders(userId.toString());
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ALL_ORDERS_FETCHED_SUCCESSFULLY, data: orders });
});

const updateOrder = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const updateData = req.body;
    const updatedOrder = await orderServices.updateOrder(_id as string, updateData);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ORDER_UPDATED_SUCCESSFULLY, data: updatedOrder });
});

const deleteOrder = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const deletedOrder = await orderServices.deleteOrder(_id as string);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ORDER_DELETED_SUCCESSFULLY, data: deletedOrder });
});

const softDeleteOrder = catchAsync(async(req: Request, res: Response) => {
    const { _id } = req.params;
    if (!req.user) throw new AppError("Unauthorized", StatusCode.UNAUTHORIZED);
    
    const result = await orderServices.softDeleteOrderByUser(_id as string, req.user._id.toString());
    res.status(StatusCode.OK).json({ success: true, message: "Order removed from history successfully", data: result });
});

const cancelOrder = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const { abandon } = req.query;
    const userId = req.user?._id?.toString();
    const uuid = req.cookies?.guestUuid;
    let isAdminUser = false;
    if (req.user) {
        const role = await roleModel.findById(req.user.userRole);
        if (role && role.roleName.toLowerCase() === "admin") {
            isAdminUser = true;
        }
    }
    const cancelledOrder = await orderServices.cancelOrder(_id as string, isAdminUser, userId, uuid, abandon === 'true');
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ORDER_CANCELLED_SUCCESSFULLY, data: cancelledOrder });
});

const updateStatus = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const { orderStatus } = req.body;
    const updatedOrder = await orderServices.updateStatus(_id as string, orderStatus);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ORDER_STATUS_UPDATED_SUCCESSFULLY, data: updatedOrder });
});



export default {
    addOrder,
    getAllOrder,
    getOrderById,
    getMyOrders,
    updateOrder,
    deleteOrder,
    cancelOrder,
    softDeleteOrder,
    updateStatus,
    bulkUpdateStatus
}
