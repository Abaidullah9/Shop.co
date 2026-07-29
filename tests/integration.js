"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy";
const supertest_1 = __importDefault(require("supertest"));
const server_1 = require("../src/server");
const mongoose_1 = __importDefault(require("mongoose"));
async function runIntegrationTests() {
    console.log("--- Starting Integration Tests ---");
    try {
        // Connect to local DB for tests if not already connected
        if (mongoose_1.default.connection.readyState === 0) {
            await mongoose_1.default.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/ecommerce");
            console.log("DB Connected for integration tests.");
        }
        // Test Rate Limiter (Login allows max 5 requests)
        console.log("\nTesting Login Rate Limiter (Max 5 requests per 15 min)...");
        let rateLimitHit = false;
        for (let i = 0; i < 7; i++) {
            const res = await (0, supertest_1.default)(server_1.app)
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
    }
    catch (err) {
        console.error("\n❌ Integration Test Failed:", err.message);
        process.exit(1);
    }
    finally {
        await mongoose_1.default.connection.close();
        process.exit(0);
    }
}
runIntegrationTests();
//# sourceMappingURL=integration.js.map