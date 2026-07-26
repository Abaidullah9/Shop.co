import mongoose from "mongoose";
import orderModel from "../models/order.model";
import userModel from "../models/user.model";
import productModel from "../models/product.model";
import { OrderStatus, OrderPaymentStatus } from "../utils/helper/constants/enum";

export const getDashboardOverview = async () => {
    // 1. Total Revenue (Exclude CANCELLED orders)
    const revenueAggregation = await orderModel.aggregate([
        { $match: { isDeleted: false, orderStatus: { $ne: OrderStatus.CANCELLED }, paymentStatus: OrderPaymentStatus.PAID } },
        { $group: { _id: null, totalRevenue: { $sum: "$total" } } }
    ]);
    const totalRevenue = revenueAggregation.length > 0 ? revenueAggregation[0].totalRevenue : 0;

    // 2. Total Orders
    const totalOrders = await orderModel.countDocuments({ isDeleted: false });

    // 3. Total Customers
    const totalCustomers = await userModel.countDocuments({ isDeleted: false });

    // 4. Total Active Products
    const totalProducts = await productModel.countDocuments({ isActive: true });

    return {
        totalRevenue,
        totalOrders,
        totalCustomers,
        totalProducts
    };
};

export const getSalesChartData = async (timeframe: 'daily' | 'weekly' | 'monthly' = 'daily') => {
    let dateFormat;
    if (timeframe === 'monthly') {
        dateFormat = "%Y-%m";
    } else if (timeframe === 'weekly') {
        dateFormat = "%G-%V";
    } else {
        dateFormat = "%Y-%m-%d";
    }

    const salesData = await orderModel.aggregate([
        { $match: { isDeleted: false, orderStatus: { $ne: OrderStatus.CANCELLED }, paymentStatus: OrderPaymentStatus.PAID } },
        {
            $group: {
                _id: { $dateToString: { format: dateFormat, date: "$createdAt" } },
                revenue: { $sum: "$total" },
                ordersCount: { $sum: 1 }
            }
        },
        { $sort: { _id: 1 } }
    ]);

    return salesData;
};

export const getOrderStatusDistribution = async () => {
    const distribution = await orderModel.aggregate([
        { $match: { isDeleted: false } },
        {
            $group: {
                _id: "$orderStatus",
                count: { $sum: 1 }
            }
        }
    ]);
    return distribution;
};

export const getTopSellingProducts = async (limit: number = 5) => {
    const topProducts = await orderModel.aggregate([
        { $match: { isDeleted: false, orderStatus: { $ne: OrderStatus.CANCELLED }, paymentStatus: OrderPaymentStatus.PAID } },
        { $unwind: "$products" },
        {
            $group: {
                _id: "$products.productId",
                productName: { $first: "$products.productName" },
                productImage: { $first: "$products.productImage" },
                totalQuantitySold: { $sum: "$products.quantityOrderedByUser" },
                totalRevenue: { $sum: "$products.subtotal" }
            }
        },
        { $sort: { totalQuantitySold: -1 } },
        { $limit: limit }
    ]);

    return topProducts;
};

export const getRecentOrders = async (limit: number = 10) => {
    const orders = await orderModel.find({ isDeleted: false })
        .sort({ createdAt: -1 })
        .limit(limit)
        .populate('userId', 'userName userEmail')
        .select('total orderStatus paymentStatus createdAt paymentMethod products');
    
    return orders;
};

export const getPublicStats = async () => {
    const totalProducts = await productModel.countDocuments({ isActive: true });
    const totalCustomers = await userModel.countDocuments({ isDeleted: false });
    const totalBrands = await productModel.distinct('brandId').then(brands => brands.length);
    
    return {
        totalProducts,
        totalCustomers,
        totalBrands
    };
};
