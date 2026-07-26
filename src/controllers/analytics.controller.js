"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const messages_1 = require("../utils/helper/constants/messages");
const enum_1 = require("../utils/helper/constants/enum");
const analyticsService = __importStar(require("../services/analytics.services"));
const catchAsync_1 = __importDefault(require("../utils/helper/catchAsync"));
const getOverview = (0, catchAsync_1.default)(async (req, res) => {
    const overview = await analyticsService.getDashboardOverview();
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ANALYTICS_FETCHED_SUCCESSFULLY, data: overview });
});
const getSalesChart = (0, catchAsync_1.default)(async (req, res) => {
    const timeframe = req.query.timeframe || 'daily';
    const chartData = await analyticsService.getSalesChartData(timeframe);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ANALYTICS_FETCHED_SUCCESSFULLY, data: chartData });
});
const getOrderDistribution = (0, catchAsync_1.default)(async (req, res) => {
    const distribution = await analyticsService.getOrderStatusDistribution();
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ANALYTICS_FETCHED_SUCCESSFULLY, data: distribution });
});
const getTopProducts = (0, catchAsync_1.default)(async (req, res) => {
    const rawLimit = parseInt(req.query.limit) || 5;
    const limit = Math.min(Math.max(rawLimit, 1), 50); // Min 1, Max 50
    const topProducts = await analyticsService.getTopSellingProducts(limit);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ANALYTICS_FETCHED_SUCCESSFULLY, data: topProducts });
});
const getRecentOrders = (0, catchAsync_1.default)(async (req, res) => {
    const limit = parseInt(req.query.limit) || 10;
    const recentOrders = await analyticsService.getRecentOrders(limit);
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ANALYTICS_FETCHED_SUCCESSFULLY, data: recentOrders });
});
const getPublicStats = (0, catchAsync_1.default)(async (req, res) => {
    const stats = await analyticsService.getPublicStats();
    res.status(enum_1.StatusCode.OK).json({ success: true, message: messages_1.MESSAGES.ANALYTICS_FETCHED_SUCCESSFULLY, data: stats });
});
exports.default = {
    getOverview,
    getSalesChart,
    getOrderDistribution,
    getTopProducts,
    getRecentOrders,
    getPublicStats
};
//# sourceMappingURL=analytics.controller.js.map