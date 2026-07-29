"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startAbandonedCheckoutCron = void 0;
const node_cron_1 = __importDefault(require("node-cron"));
const order_model_1 = __importDefault(require("../../models/order.model"));
const enum_1 = require("../helper/constants/enum");
const mongoose_1 = __importDefault(require("mongoose"));
const service_helpers_1 = require("../helper/service.helpers");
const user_model_1 = __importDefault(require("../../models/user.model"));
const email_services_1 = require("../helper/email.services");
const startAbandonedCheckoutCron = () => {
    // Run every 5 minutes
    node_cron_1.default.schedule("*/5 * * * *", async () => {
        try {
            console.log("[CRON] Running abandoned checkout job...");
            // Threshold is 60 minutes ago
            const thresholdTime = new Date(Date.now() - 60 * 60 * 1000);
            // Fetch pending Stripe orders older than 60 minutes
            const staleOrders = await order_model_1.default.find({
                orderStatus: enum_1.OrderStatus.PENDING,
                paymentMethod: "Stripe",
                createdAt: { $lt: thresholdTime }
            });
            if (staleOrders.length === 0) {
                return;
            }
            for (const order of staleOrders) {
                const session = await mongoose_1.default.startSession();
                const updatedOrder = await (0, service_helpers_1.executeTransaction)(session, async () => {
                    const orderToUpdate = await order_model_1.default.findOneAndUpdate({ _id: order._id, orderStatus: enum_1.OrderStatus.PENDING }, { orderStatus: enum_1.OrderStatus.CANCELLED }, { returnDocument: 'after', session });
                    if (orderToUpdate) {
                        await (0, service_helpers_1.handleStockTransition)(orderToUpdate, enum_1.OrderStatus.PENDING, enum_1.OrderStatus.CANCELLED, session);
                    }
                    return orderToUpdate;
                });
                session.endSession();
                if (updatedOrder) {
                    console.warn(`[CRON] ALERT: Order ${order._id} cancelled due to checkout abandonment.`);
                    // Post-transaction: Send Abandoned Cart Email
                    if (updatedOrder.userId) {
                        user_model_1.default.findById(updatedOrder.userId).then(user => {
                            if (user && user.userEmail) {
                                (0, email_services_1.sendAbandonedCartReminder)(user.userEmail, updatedOrder._id.toString()).catch(console.error);
                            }
                        }).catch(console.error);
                    }
                }
            }
        }
        catch (error) {
            console.error("[CRON] Error during abandoned checkout job:", error);
        }
    });
};
exports.startAbandonedCheckoutCron = startAbandonedCheckoutCron;
//# sourceMappingURL=abandonedCheckoutCron.js.map