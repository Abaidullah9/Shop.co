import { Request, Response } from "express";
import { MESSAGES } from "../utils/helper/constants/messages";
import { StatusCode } from "../utils/helper/constants/enum";
import * as analyticsService from "../services/analytics.services";
import catchAsync from "../utils/helper/catchAsync";

const getOverview = catchAsync(async (_req: Request, res: Response) => {
    const overview = await analyticsService.getDashboardOverview();
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.ANALYTICS_FETCHED_SUCCESSFULLY,
        data: overview,
    });
});

const getSalesChart = catchAsync(async (req: Request, res: Response) => {
    const rawTimeframe = String(req.query.timeframe || "daily");
    const timeframe: "daily" | "weekly" | "monthly" =
        rawTimeframe === "weekly" || rawTimeframe === "monthly" ? rawTimeframe : "daily";
    const chartData = await analyticsService.getSalesChartData(timeframe);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.ANALYTICS_FETCHED_SUCCESSFULLY,
        data: chartData,
    });
});

const getOrderDistribution = catchAsync(async (_req: Request, res: Response) => {
    const distribution = await analyticsService.getOrderStatusDistribution();
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.ANALYTICS_FETCHED_SUCCESSFULLY,
        data: distribution,
    });
});

const getTopProducts = catchAsync(async (req: Request, res: Response) => {
    const rawLimit = parseInt(String(req.query.limit || "5"), 10) || 5;
    const limit = Math.min(Math.max(rawLimit, 1), 50);
    const topProducts = await analyticsService.getTopSellingProducts(limit);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.ANALYTICS_FETCHED_SUCCESSFULLY,
        data: topProducts,
    });
});

const getRecentOrders = catchAsync(async (req: Request, res: Response) => {
    const rawLimit = parseInt(String(req.query.limit || "10"), 10) || 10;
    const limit = Math.min(Math.max(rawLimit, 1), 100);
    const recentOrders = await analyticsService.getRecentOrders(limit);
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.ANALYTICS_FETCHED_SUCCESSFULLY,
        data: recentOrders,
    });
});

const getPublicStats = catchAsync(async (_req: Request, res: Response) => {
    const stats = await analyticsService.getPublicStats();
    res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.ANALYTICS_FETCHED_SUCCESSFULLY,
        data: stats,
    });
});

export default {
    getOverview,
    getSalesChart,
    getOrderDistribution,
    getTopProducts,
    getRecentOrders,
    getPublicStats,
};
