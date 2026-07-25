import nodemailer from "nodemailer";

// Configure Nodemailer to use Ethereal Email (fake SMTP service)
// In a real application, you would use process.env credentials for SendGrid, AWS SES, etc.
let cachedTransporter: nodemailer.Transporter | null = null;

const createTransporter = async () => {
    if (cachedTransporter) return cachedTransporter;

    if (process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.SMTP_USER && process.env.SMTP_PASS) {
        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT),
            secure: Number(process.env.SMTP_PORT) === 465,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
            },
        });
        cachedTransporter = transporter;
        return transporter;
    }

    // Generate test SMTP service account from ethereal.email if no real config
    const testAccount = await nodemailer.createTestAccount();

    const transporter = nodemailer.createTransport({
        host: "smtp.ethereal.email",
        port: 587,
        secure: false, // true for 465, false for other ports
        auth: {
            user: testAccount.user, // generated ethereal user
            pass: testAccount.pass, // generated ethereal password
        },
    });

    cachedTransporter = transporter;
    return transporter;
};

export const sendOrderConfirmation = async (userEmail: string, orderDetails: any) => {
    try {
        const transporter = await createTransporter();
        const info = await transporter.sendMail({
            from: '"E-Commerce Admin" <admin@ecommerce.test>',
            to: userEmail,
            subject: `Order Confirmation #${orderDetails._id}`,
            text: `Thank you for your order! Your total is $${orderDetails.total.toFixed(2)}.`,
            html: `<b>Thank you for your order!</b><p>Your total is $${orderDetails.total.toFixed(2)}.</p>`,
        });

        console.log(`[Email] Order Confirmation sent to ${userEmail}. Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
    } catch (error) {
        console.error(`[Email] Failed to send Order Confirmation to ${userEmail}:`, error);
    }
};

export const sendPasswordReset = async (userEmail: string, resetLink: string) => {
    try {
        const transporter = await createTransporter();
        const info = await transporter.sendMail({
            from: '"E-Commerce Admin" <admin@ecommerce.test>',
            to: userEmail,
            subject: "Password Reset Request",
            text: `Please click the following link to reset your password: ${resetLink}`,
            html: `<p>Please click the following link to reset your password:</p><a href="${resetLink}">${resetLink}</a>`,
        });

        console.log(`[Email] Password Reset sent to ${userEmail}. Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
    } catch (error) {
        console.error(`[Email] Failed to send Password Reset to ${userEmail}:`, error);
    }
};

export const sendAbandonedCartReminder = async (userEmail: string, orderId: string) => {
    try {
        const transporter = await createTransporter();
        const info = await transporter.sendMail({
            from: '"E-Commerce Admin" <admin@ecommerce.test>',
            to: userEmail,
            subject: "You left something behind!",
            text: `It looks like you left something in your cart. Return to complete your order! (Order ID: ${orderId})`,
            html: `<b>It looks like you left something in your cart!</b><p>Return to our store to complete your checkout.</p>`,
        });

        console.log(`[Email] Abandoned Cart Reminder sent to ${userEmail}. Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
    } catch (error) {
        console.error(`[Email] Failed to send Abandoned Cart Reminder to ${userEmail}:`, error);
    }
};
