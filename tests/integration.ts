import dotenv from "dotenv";
dotenv.config();
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy";
import request from "supertest";
import { app } from "../src/server"; 
import mongoose from "mongoose";

async function runIntegrationTests() {
    console.log("--- Starting Integration Tests ---");

    try {
        // Connect to dedicated test DB only
        if (mongoose.connection.readyState === 0) {
            const testUri = process.env.MONGO_URI_TEST || "mongodb://127.0.0.1:27017/shopco_test";
            await mongoose.connect(testUri);
            console.log("DB Connected for integration tests.");
        }

        // Test Rate Limiter (Login allows max 5 requests)
        console.log("\nTesting Login Rate Limiter (Max 5 requests per 15 min)...");
        let rateLimitHit = false;
        for (let i = 0; i < 7; i++) {
            const res = await request(app)
                .post("/api/users/login")
                .send({
                    userEmail: "nonexistent@example.com",
                    userPassword: "password123"
                });

            if (res.status === 429) {
                rateLimitHit = true;
                console.log(`✅ Rate limit hit on request ${i + 1}`);
                break;
            }
        }
        
        if (!rateLimitHit) {
            throw new Error("❌ Rate Limiter did not block excessive login attempts!");
        }

        console.log("\n🎉 Integration Tests Passed!");
    } catch (err: any) {
        console.error("\n❌ Integration Test Failed:", err.message);
        process.exit(1);
    } finally {
        await mongoose.connection.close();
        process.exit(0);
    }
}

runIntegrationTests();
