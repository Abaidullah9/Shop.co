import cron from "node-cron";
import orderModel from "../../models/order.model";
import { OrderStatus } from "../helper/constants/enum";
import mongoose from "mongoose";
import { handleStockTransition } from "../helper/service.helpers";
import userModel from "../../models/user.model";
import { sendAbandonedCartReminder } from "../helper/email.services";

export const startAbandonedCheckoutCron = () => {
    // Run every 5 minutes
    cron.schedule("*/5 * * * *", async () => {
        try {
            console.log("[CRON] Running abandoned checkout job...");
            
            // Threshold is 60 minutes ago
            const thresholdTime = new Date(Date.now() - 60 * 60 * 1000);

            // Fetch pending Stripe orders older than 60 minutes
            const staleOrders = await orderModel.find({
                orderStatus: OrderStatus.PENDING,
                paymentMethod: "Stripe", 
                createdAt: { $lt: thresholdTime }
            });

            if (staleOrders.length === 0) {
                return;
            }

            for (const order of staleOrders) {
                // Atomic conditional update to claim this order for cancellation
                // This makes it safe even if multiple cron instances are running
                const updatedOrder = await orderModel.findOneAndUpdate(
                    { _id: order._id, orderStatus: OrderStatus.PENDING },
                    { orderStatus: OrderStatus.CANCELLED },
                    { returnDocument: 'after' }
                );

                if (updatedOrder) {
                    console.warn(`[CRON] ALERT: Order ${order._id} cancelled due to checkout abandonment.`);
                    await handleStockTransition(
                        updatedOrder, 
                        OrderStatus.PENDING, 
                        OrderStatus.CANCELLED, 
                        null
                    );

                    // Post-transaction: Send Abandoned Cart Email
                    if (updatedOrder.userId) {
                        userModel.findById(updatedOrder.userId).then(user => {
                            if (user && user.userEmail) {
                                sendAbandonedCartReminder(user.userEmail, updatedOrder._id.toString()).catch(console.error);
                            }
                        }).catch(console.error);
                    }
                }
            }
        } catch (error) {
            console.error("[CRON] Error during abandoned checkout job:", error);
        }
    });
};
