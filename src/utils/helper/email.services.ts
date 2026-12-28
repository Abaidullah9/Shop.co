import nodemailer from "nodemailer";
import { env } from "../../config/env.config";
import logger from "./logger";

let cachedTransporter: nodemailer.Transporter | null = null;

const createTransporter = async (): Promise<nodemailer.Transporter | null> => {
    if (cachedTransporter) return cachedTransporter;

    if (env.SMTP_HOST && env.SMTP_PORT && env.SMTP_USER && env.SMTP_PASS) {
        const transporter = nodemailer.createTransport({
            host: env.SMTP_HOST,
            port: env.SMTP_PORT,
            secure: env.SMTP_PORT === 465,
            auth: {
                user: env.SMTP_USER,
                pass: env.SMTP_PASS,
            },
        });
        cachedTransporter = transporter;
        return transporter;
    }

    if (env.NODE_ENV === "production") {
        // Never send real reset links through a disposable Ethereal test inbox in production.
        logger.error("[Email] SMTP is not configured in production; email skipped. Set SMTP_HOST/PORT/USER/PASS.");
        return null;
    }

    // Generate test SMTP service account from ethereal.email if no real config (dev only)
    const testAccount = await nodemailer.createTestAccount();
    const transporter = nodemailer.createTransport({
        host: "smtp.ethereal.email",
        port: 587,
        secure: false,
        auth: {
            user: testAccount.user,
            pass: testAccount.pass,
        },
    });

    cachedTransporter = transporter;
    return transporter;
};

interface OrderEmailPayload {
    _id: unknown;
    total: number;
}

export const sendOrderConfirmation = async (
    userEmail: string,
    orderDetails: OrderEmailPayload
): Promise<void> => {
    try {
        const transporter = await createTransporter();
        if (!transporter) return;
        const totalFormatted = Number(orderDetails.total || 0).toFixed(2);
        const info = await transporter.sendMail({
            from: env.SMTP_FROM,
            to: userEmail,
            subject: `Order Confirmation #${String(orderDetails._id)}`,
            text: `Thank you for your order! Your total is $${totalFormatted}.`,
            html: `<b>Thank you for your order!</b><p>Your total is $${totalFormatted}.</p>`,
        });

        const previewUrl = nodemailer.getTestMessageUrl(info);
        logger.info(
            `[Email] Order Confirmation sent to ${userEmail}${previewUrl && env.NODE_ENV !== "production" ? `. Preview: ${previewUrl}` : ""}`
        );
    } catch (error) {
        logger.error(`[Email] Failed to send Order Confirmation to ${userEmail}:`, error);
    }
};

export const sendPasswordReset = async (userEmail: string, resetLink: string): Promise<void> => {
    try {
        const transporter = await createTransporter();
        if (!transporter) return;
        const info = await transporter.sendMail({
            from: env.SMTP_FROM,
            to: userEmail,
            subject: "Password Reset Request — Shop.co",
            text: `Please click the following link to reset your password: ${resetLink}`,
            html: `<p>Please click the following link to reset your password:</p><a href="${resetLink}">Reset Password</a>`,
        });

        const previewUrl = nodemailer.getTestMessageUrl(info);
        logger.info(
            `[Email] Password Reset sent to ${userEmail}${previewUrl && env.NODE_ENV === "development" ? `. Preview: ${previewUrl}` : ""}`
        );
    } catch (error) {
        logger.error(`[Email] Failed to send Password Reset to ${userEmail}:`, error);
    }
};

export const sendAbandonedCartReminder = async (userEmail: string, orderId: string): Promise<void> => {
    try {
        const transporter = await createTransporter();
        if (!transporter) return;
        const info = await transporter.sendMail({
            from: env.SMTP_FROM,
            to: userEmail,
            subject: "You left something behind at Shop.co!",
            text: `It looks like you left something in your cart. Return to complete your order! (Order ID: ${orderId})`,
            html: `<b>It looks like you left something in your cart!</b><p>Return to our store to complete your checkout.</p>`,
        });

        const previewUrl = nodemailer.getTestMessageUrl(info);
        logger.info(
            `[Email] Abandoned Cart Reminder sent to ${userEmail}${previewUrl && env.NODE_ENV !== "production" ? `. Preview: ${previewUrl}` : ""}`
        );
    } catch (error) {
        logger.error(`[Email] Failed to send Abandoned Cart Reminder to ${userEmail}:`, error);
    }
};
