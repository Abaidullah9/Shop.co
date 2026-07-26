import { IOrder } from "../models/order.model";
import { CreateOrderDto } from "../utils/dtos/dtos/order.dto";
import { OrderStatus } from "../utils/helper/constants/enum";
import mongoose from "mongoose";
declare const addOrder: (userId: string | undefined, uuid: string | undefined, orderData: CreateOrderDto) => Promise<(mongoose.Document<unknown, {}, IOrder, {}, mongoose.DefaultSchemaOptions> & IOrder & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}) | undefined>;
declare const getAllOrder: (query?: {
    page?: string;
    limit?: string;
    sort?: string;
    status?: string;
    search?: string;
}) => Promise<{
    totalItems: number;
    totalPages: number;
    currentPage: number;
    limit: number;
    hasNext: boolean;
    hasPrev: boolean;
    orders: (mongoose.Document<unknown, {}, IOrder, {}, mongoose.DefaultSchemaOptions> & IOrder & Required<{
        _id: mongoose.Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    })[];
    totalOrders: number;
}>;
declare const getOrderById: (_id: string, isAdminUser?: boolean, userId?: string, uuid?: string) => Promise<(mongoose.Document<unknown, {}, IOrder, {}, mongoose.DefaultSchemaOptions> & IOrder & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}) | null>;
declare const getMyOrders: (userId: string) => Promise<(mongoose.Document<unknown, {}, IOrder, {}, mongoose.DefaultSchemaOptions> & IOrder & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
})[]>;
declare const updateOrder: (_id: string, updateData: Partial<IOrder>) => Promise<(mongoose.Document<unknown, {}, IOrder, {}, mongoose.DefaultSchemaOptions> & IOrder & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}) | null>;
declare const bulkUpdateStatus: (orderIds: string[], toStatus: string) => Promise<{
    modifiedCount: number;
    totalMatched: number;
}>;
declare const deleteOrder: (_id: string) => Promise<(mongoose.Document<unknown, {}, IOrder, {}, mongoose.DefaultSchemaOptions> & IOrder & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}) | null>;
declare const softDeleteOrderByUser: (_id: string, userId: string) => Promise<(mongoose.Document<unknown, {}, IOrder, {}, mongoose.DefaultSchemaOptions> & IOrder & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}) | null>;
declare const cancelOrder: (_id: string, isAdminUser?: boolean, userId?: string, uuid?: string, abandon?: boolean) => Promise<mongoose.Document<unknown, {}, IOrder, {}, mongoose.DefaultSchemaOptions> & IOrder & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const updateStatus: (_id: string, newStatus: OrderStatus) => Promise<mongoose.Document<unknown, {}, IOrder, {}, mongoose.DefaultSchemaOptions> & IOrder & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const _default: {
    addOrder: typeof addOrder;
    getAllOrder: typeof getAllOrder;
    getOrderById: typeof getOrderById;
    getMyOrders: typeof getMyOrders;
    updateOrder: typeof updateOrder;
    deleteOrder: typeof deleteOrder;
    cancelOrder: typeof cancelOrder;
    softDeleteOrderByUser: typeof softDeleteOrderByUser;
    updateStatus: typeof updateStatus;
    bulkUpdateStatus: typeof bulkUpdateStatus;
};
export default _default;
//# sourceMappingURL=order.services.d.ts.map