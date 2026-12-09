import cron, { ScheduledTask } from "node-cron";
import mongoose from "mongoose";
import orderModel from "../../models/order.model";
import userModel from "../../models/user.model";
import { OrderStatus } from "../helper/constants/enum";
import { handleStockTransition, executeTransaction } from "../helper/service.helpers";
import { sendAbandonedCartReminder } from "../helper/email.services";
import logger from "../helper/logger";

let isJobRunning = false;

export const startAbandonedCheckoutCron = (): ScheduledTask => {
    // Run every 5 minutes
    return cron.schedule("*/5 * * * *", async () => {
        if (isJobRunning) {
            logger.warn("[CRON] Skipping abandoned checkout run — previous run still in progress.");
            return;
        }
        isJobRunning = true;

        try {
            logger.debug("[CRON] Running abandoned checkout job...");

            // Threshold is 60 minutes ago
            const thresholdTime = new Date(Date.now() - 60 * 60 * 1000);

            const staleOrders = await orderModel.find({
                orderStatus: OrderStatus.PENDING,
                paymentMethod: "Stripe",
                createdAt: { $lt: thresholdTime },
            });

            if (staleOrders.length === 0) {
                return;
            }

            for (const order of staleOrders) {
                const session = await mongoose.startSession();
                try {
                    const updatedOrder = await executeTransaction(session, async () => {
                        const orderToUpdate = await orderModel.findOneAndUpdate(
                            { _id: order._id, orderStatus: OrderStatus.PENDING },
                            { orderStatus: OrderStatus.CANCELLED },
                            { returnDocument: "after", session }
                        );

                        if (orderToUpdate) {
                            await handleStockTransition(
                                orderToUpdate,
                                OrderStatus.PENDING,
                                OrderStatus.CANCELLED,
                                session
                            );
                        }
                        return orderToUpdate;
                    });

                    if (updatedOrder) {
                        logger.warn(`[CRON] Order ${String(order._id)} cancelled due to checkout abandonment.`);

                        if (updatedOrder.userId) {
                            userModel
                                .findById(updatedOrder.userId)
                                .then((user) => {
                                    if (user?.userEmail) {
                                        sendAbandonedCartReminder(
                                            user.userEmail,
                                            String(updatedOrder._id)
                                        ).catch((err) => logger.error("[CRON] Email reminder failed:", err));
                                    }
                                })
                                .catch((err) => logger.error("[CRON] User lookup failed:", err));
                        }
                    }
                } catch (orderError) {
                    logger.error(`[CRON] Failed cancelling abandoned order ${String(order._id)}:`, orderError);
                } finally {
                    await session.endSession();
                }
            }
        } catch (error) {
            logger.error("[CRON] Error during abandoned checkout job:", error);
        } finally {
            isJobRunning = false;
        }
    });
};
