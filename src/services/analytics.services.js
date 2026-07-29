"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPublicStats = exports.getRecentOrders = exports.getTopSellingProducts = exports.getOrderStatusDistribution = exports.getSalesChartData = exports.getDashboardOverview = void 0;
const order_model_1 = __importDefault(require("../models/order.model"));
const user_model_1 = __importDefault(require("../models/user.model"));
const product_model_1 = __importDefault(require("../models/product.model"));
const enum_1 = require("../utils/helper/constants/enum");
const getDashboardOverview = async () => {
    // 1. Total Revenue (Exclude CANCELLED orders)
    const revenueAggregation = await order_model_1.default.aggregate([
        { $match: { isDeleted: false, orderStatus: { $ne: enum_1.OrderStatus.CANCELLED }, paymentStatus: enum_1.OrderPaymentStatus.PAID } },
        { $group: { _id: null, totalRevenue: { $sum: "$total" } } }
    ]);
    const totalRevenue = revenueAggregation.length > 0 ? revenueAggregation[0].totalRevenue : 0;
    // 2. Total Orders
    const totalOrders = await order_model_1.default.countDocuments({ isDeleted: false });
    // 3. Total Customers
    const totalCustomers = await user_model_1.default.countDocuments({ isDeleted: false });
    // 4. Total Active Products
    const totalProducts = await product_model_1.default.countDocuments({ isActive: true });
    return {
        totalRevenue,
        totalOrders,
        totalCustomers,
        totalProducts
    };
};
exports.getDashboardOverview = getDashboardOverview;
const getSalesChartData = async (timeframe = 'daily') => {
    let dateFormat;
    if (timeframe === 'monthly') {
        dateFormat = "%Y-%m";
    }
    else if (timeframe === 'weekly') {
        dateFormat = "%G-%V";
    }
    else {
        dateFormat = "%Y-%m-%d";
    }
    const salesData = await order_model_1.default.aggregate([
        { $match: { isDeleted: false, orderStatus: { $ne: enum_1.OrderStatus.CANCELLED }, paymentStatus: enum_1.OrderPaymentStatus.PAID } },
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
exports.getSalesChartData = getSalesChartData;
const getOrderStatusDistribution = async () => {
    const distribution = await order_model_1.default.aggregate([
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
exports.getOrderStatusDistribution = getOrderStatusDistribution;
const getTopSellingProducts = async (limit = 5) => {
    const topProducts = await order_model_1.default.aggregate([
        { $match: { isDeleted: false, orderStatus: { $ne: enum_1.OrderStatus.CANCELLED }, paymentStatus: enum_1.OrderPaymentStatus.PAID } },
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
exports.getTopSellingProducts = getTopSellingProducts;
const getRecentOrders = async (limit = 10) => {
    const orders = await order_model_1.default.find({ isDeleted: false })
        .sort({ createdAt: -1 })
        .limit(limit)
        .populate('userId', 'userName userEmail')
        .select('total orderStatus paymentStatus createdAt paymentMethod products');
    return orders;
};
exports.getRecentOrders = getRecentOrders;
const getPublicStats = async () => {
    const totalProducts = await product_model_1.default.countDocuments({ isActive: true });
    const totalCustomers = await user_model_1.default.countDocuments({ isDeleted: false });
    const totalBrands = await product_model_1.default.distinct('brandId').then(brands => brands.length);
    return {
        totalProducts,
        totalCustomers,
        totalBrands
    };
};
exports.getPublicStats = getPublicStats;
//# sourceMappingURL=analytics.services.js.map