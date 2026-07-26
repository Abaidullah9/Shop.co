import { Request, Response } from "express";
import { MESSAGES } from "../utils/helper/constants/messages";
import { StatusCode } from "../utils/helper/constants/enum";
import * as analyticsService from "../services/analytics.services";
import catchAsync from "../utils/helper/catchAsync";

const getOverview = catchAsync(async (req: Request, res: Response) => {
    const overview = await analyticsService.getDashboardOverview();
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ANALYTICS_FETCHED_SUCCESSFULLY, data: overview });
});

const getSalesChart = catchAsync(async (req: Request, res: Response) => {
    const timeframe = (req.query.timeframe as 'daily' | 'weekly' | 'monthly') || 'daily';
    const chartData = await analyticsService.getSalesChartData(timeframe);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ANALYTICS_FETCHED_SUCCESSFULLY, data: chartData });
});

const getOrderDistribution = catchAsync(async (req: Request, res: Response) => {
    const distribution = await analyticsService.getOrderStatusDistribution();
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ANALYTICS_FETCHED_SUCCESSFULLY, data: distribution });
});

const getTopProducts = catchAsync(async (req: Request, res: Response) => {
    const rawLimit = parseInt(req.query.limit as string) || 5;
    const limit = Math.min(Math.max(rawLimit, 1), 50); // Min 1, Max 50
    const topProducts = await analyticsService.getTopSellingProducts(limit);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ANALYTICS_FETCHED_SUCCESSFULLY, data: topProducts });
});

const getRecentOrders = catchAsync(async (req: Request, res: Response) => {
    const limit = parseInt(req.query.limit as string) || 10;
    const recentOrders = await analyticsService.getRecentOrders(limit);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ANALYTICS_FETCHED_SUCCESSFULLY, data: recentOrders });
});

const getPublicStats = catchAsync(async (req: Request, res: Response) => {
    const stats = await analyticsService.getPublicStats();
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ANALYTICS_FETCHED_SUCCESSFULLY, data: stats });
});

export default {
    getOverview,
    getSalesChart,
    getOrderDistribution,
    getTopProducts,
    getRecentOrders,
    getPublicStats
};
