import mongoose from "mongoose";
export declare const getDashboardOverview: () => Promise<{
    totalRevenue: any;
    totalOrders: number;
    totalCustomers: number;
    totalProducts: number;
}>;
export declare const getSalesChartData: (timeframe?: 'daily' | 'weekly' | 'monthly') => Promise<any[]>;
export declare const getOrderStatusDistribution: () => Promise<any[]>;
export declare const getTopSellingProducts: (limit?: number) => Promise<any[]>;
export declare const getRecentOrders: (limit?: number) => Promise<(mongoose.Document<unknown, {}, import("../models/order.model").IOrder, {}, mongoose.DefaultSchemaOptions> & import("../models/order.model").IOrder & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
})[]>;
export declare const getPublicStats: () => Promise<{
    totalProducts: number;
    totalCustomers: number;
    totalBrands: number;
}>;
//# sourceMappingURL=analytics.services.d.ts.map