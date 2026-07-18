import cron from "node-cron";
import orderModel from "../../models/order.model";
import { OrderStatus } from "../helper/constants/enum";
import mongoose from "mongoose";
import { handleStockTransition } from "../helper/service.helpers";

export const startAbandonedCheckoutCron = () => {
    // Run every 5 minutes
    cron.schedule("*/5 * * * *", async () => {
        const session = await mongoose.startSession();
        session.startTransaction();
        try {
            console.log("[CRON] Running abandoned checkout job...");
            
            // Threshold is 60 minutes ago
            const thresholdTime = new Date(Date.now() - 60 * 60 * 1000);

            // Fetch pending Stripe orders older than 60 minutes
            const staleOrders = await orderModel.find({
                orderStatus: OrderStatus.PENDING,
                paymentMethod: "Stripe", 
                createdAt: { $lt: thresholdTime }
            }).session(session);

            if (staleOrders.length === 0) {
                await session.commitTransaction();
                return;
            }

            for (const order of staleOrders) {
                // Atomic conditional update to claim this order for cancellation
                // This makes it safe even if multiple cron instances are running
                const updatedOrder = await orderModel.findOneAndUpdate(
                    { _id: order._id, orderStatus: OrderStatus.PENDING },
                    { orderStatus: OrderStatus.CANCELLED },
                    { new: true, session }
                );

                if (updatedOrder) {
                    console.warn(`[CRON] ALERT: Order ${order._id} cancelled due to checkout abandonment.`);
                    await handleStockTransition(
                        updatedOrder, 
                        OrderStatus.PENDING, 
                        OrderStatus.CANCELLED, 
                        session
                    );
                }
            }
            await session.commitTransaction();
        } catch (error) {
            console.error("[CRON] Error during abandoned checkout job:", error);
            await session.abortTransaction();
        } finally {
            session.endSession();
        }
    });
};
