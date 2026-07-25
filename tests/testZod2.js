const { z, ZodError } = require("zod");
const createOrderSchema = z.object({
    body: z.object({
        paymentMethod: z.enum(["Stripe", "COD", "Cash on Delivery"], {
            errorMap: () => ({ message: "Invalid payment method. Allowed methods are: Stripe, COD, Cash on Delivery" })
        }),
        shippingAddress: z.object({
            userName: z.string().min(1, "Username is required"),
            phone: z.string().min(1, "Phone number is required"),
            street: z.string().min(1, "Street is required"),
            city: z.string().min(1, "City is required"),
            state: z.string().min(1, "State is required"),
            country: z.string().min(1, "Country is required"),
            zipcode: z.string().min(1, "Zipcode is required"),
        }).optional()
    })
});

try {
    createOrderSchema.parse({
        body: { paymentMethod: "Credit Card", shippingAddress: {
            userName: "John Doe",
            phone: "1234567890",
            street: "Test St",
            city: "Test City",
            state: "TS",
            country: "Testland",
            zipcode: "12345"
        } }
    });
    console.log("Success");
} catch (err) {
    if (err instanceof ZodError) {
        console.log("Is ZodError:", true);
        console.log("err.errors:", err.errors);
        console.log("err.errors.map:", err.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(", "));
    }
}
