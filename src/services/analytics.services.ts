import orderModel from "../models/order.model";
import userModel from "../models/user.model";
import productModel from "../models/product.model";
import { OrderStatus, OrderPaymentStatus } from "../utils/helper/constants/enum";

const ACTIVE_REVENUE_ORDER_MATCH = {
    isDeleted: false,
    orderStatus: { $nin: [OrderStatus.CANCELLED, OrderStatus.RETURNED] },
    paymentStatus: OrderPaymentStatus.PAID,
};

export const getDashboardOverview = async () => {
    const [revenueAggregation, totalOrders, totalCustomers, totalProducts] = await Promise.all([
        orderModel.aggregate([
            { $match: ACTIVE_REVENUE_ORDER_MATCH },
            { $group: { _id: null, totalRevenue: { $sum: "$total" } } },
        ]),
        orderModel.countDocuments({ isDeleted: false }),
        userModel.countDocuments({ isDeleted: false }),
        productModel.countDocuments({ isActive: true, isDeleted: false }),
    ]);

    const totalRevenue = revenueAggregation.length > 0 ? revenueAggregation[0].totalRevenue : 0;

    return {
        totalRevenue,
        totalOrders,
        totalCustomers,
        totalProducts,
    };
};

export const getSalesChartData = async (timeframe: "daily" | "weekly" | "monthly" = "daily") => {
    let dateFormat = "%Y-%m-%d";
    if (timeframe === "monthly") {
        dateFormat = "%Y-%m";
    } else if (timeframe === "weekly") {
        dateFormat = "%G-%V";
    }

    return orderModel.aggregate([
        { $match: ACTIVE_REVENUE_ORDER_MATCH },
        {
            $group: {
                _id: { $dateToString: { format: dateFormat, date: "$createdAt" } },
                revenue: { $sum: "$total" },
                ordersCount: { $sum: 1 },
            },
        },
        { $sort: { _id: 1 } },
    ]);
};

export const getOrderStatusDistribution = async () => {
    return orderModel.aggregate([
        { $match: { isDeleted: false } },
        {
            $group: {
                _id: "$orderStatus",
                count: { $sum: 1 },
            },
        },
    ]);
};

export const getTopSellingProducts = async (limit = 5) => {
    return orderModel.aggregate([
        { $match: ACTIVE_REVENUE_ORDER_MATCH },
        { $unwind: "$products" },
        {
            $group: {
                _id: "$products.productId",
                productName: { $first: "$products.productName" },
                productImage: { $first: "$products.productImage" },
                totalQuantitySold: { $sum: "$products.quantityOrderedByUser" },
                totalRevenue: { $sum: "$products.subtotal" },
            },
        },
        { $sort: { totalQuantitySold: -1 } },
        { $limit: limit },
    ]);
};

export const getRecentOrders = async (limit = 10) => {
    return orderModel
        .find({ isDeleted: false })
        .sort({ createdAt: -1 })
        .limit(limit)
        .populate("userId", "userName userEmail")
        .select("total orderStatus paymentStatus createdAt paymentMethod products");
};

export const getPublicStats = async () => {
    const [totalProducts, totalCustomers, brandIds] = await Promise.all([
        productModel.countDocuments({ isActive: true, isDeleted: false }),
        userModel.countDocuments({ isDeleted: false }),
        productModel.distinct("brandId", { isActive: true, isDeleted: false }),
    ]);

    return {
        totalProducts,
        totalCustomers,
        totalBrands: brandIds.length,
    };
};
