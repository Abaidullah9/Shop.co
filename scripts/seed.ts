import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import Action from "../src/models/action.model";
import Role from "../src/models/role.model";
import User from "../src/models/user.model";

dotenv.config();

const seedDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/Ecommerce-1');
        console.log("Connected to DB...");

        // Clear existing data
        await Action.deleteMany({});
        await Role.deleteMany({});
        await User.deleteMany({});
        console.log("Cleared existing Actions, Roles, and Users.");

        // Create Actions
        const actionsList = [
            "manage_users", "manage_roles", "manage_actions", "manage_products",
            "manage_product_variants", "manage_categories", "manage_brands",
            "manage_colors", "manage_sizes", "manage_cart", "manage_coupon",
            "manage_orders", "manage_payments", "manage_reviews", "manage_sales",
            "manage_shipping_addresses"
        ];

        const createdActions = [];
        for (const actionName of actionsList) {
            const action = await Action.create({
                actionName,
                actionDescription: `Permission to ${actionName.replace('_', ' ')}`
            });
            createdActions.push(action._id);
        }
        console.log(`Seeded ${createdActions.length} actions.`);

        // Create Roles
        const adminRole = await Role.create({
            roleName: "Admin",
            roleAction: createdActions // Admin gets all actions
        });

        const customerRole = await Role.create({
            roleName: "Customer",
            roleAction: [] // Customer gets no dashboard actions by default
        });
        console.log("Seeded Admin and Customer roles.");

        // Create Users
        const hashedPassword = await bcrypt.hash("password123", 10);
        
        await User.create({
            userName: "System Admin",
            userEmail: "admin@example.com",
            userPassword: hashedPassword,
            userRole: adminRole._id
        });

        await User.create({
            userName: "John Customer",
            userEmail: "customer@example.com",
            userPassword: hashedPassword,
            userRole: customerRole._id
        });
        console.log("Seeded Admin user and Customer user (password: password123).");

        console.log("Database seeded successfully!");
        process.exit(0);
    } catch (error) {
        console.error("Error seeding DB:", error);
        process.exit(1);
    }
};

seedDB();
