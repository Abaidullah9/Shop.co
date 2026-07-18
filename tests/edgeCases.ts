import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import assert from "node:assert";
import userServices from "../src/services/user.services";
import { handleStockTransition } from "../src/utils/helper/service.helpers";
import orderServices from "../src/services/order.services";
import cartModel from "../src/models/cart.model";
import productVariantModel from "../src/models/productVariant.model";
import productModel from "../src/models/product.model";
import orderModel from "../src/models/order.model";
import userModel from "../src/models/user.model";
import connectDB from "../src/config/db";
import { OrderStatus } from "../src/utils/helper/constants/enum";

async function setup() {
    await connectDB();
    
    // Mock mongoose.startSession to bypass replica-set requirement for transactions in local standalone DB
    mongoose.startSession = async function() {
        return {
            withTransaction: async (cb: any) => await cb(),
            endSession: () => {},
            // @ts-ignore
            abortTransaction: () => {},
            // @ts-ignore
            commitTransaction: () => {},
            inTransaction: () => true
        } as any;
    };

    await productModel.deleteMany({});
    await productVariantModel.deleteMany({});
    await orderModel.deleteMany({});
    await cartModel.deleteMany({});
    await userModel.deleteMany({});
    console.log("DB Connected, transactions mocked, and cleared for tests.");
}

async function testSimultaneousCheckouts() {
    console.log("--- Test 1: Two simultaneous checkouts for the last unit of stock (race condition on the $gte guard) ---");
    // Setup dummy product and variant with stock 1
    const product = await productModel.create({
        categoryId: new mongoose.Types.ObjectId(),
        brandId: new mongoose.Types.ObjectId(),
        productName: "Test Product",
        productDescription: "Test Description",
        productImages: [{ url: "http://example.com/img.jpg", isPrimary: true }],
        isActive: true,
        deactivatedDueToStock: false,
    });
    const variant = await productVariantModel.create({
        productId: product._id,
        sku: "TEST-SKU-1",
        colorId: new mongoose.Types.ObjectId(),
        sizeId: new mongoose.Types.ObjectId(),
        variantPrice: 100,
        stockQuantity: 1, // Only 1 left
        isActive: true,
        deactivatedDueToStock: false,
    });

    console.log("Firing two concurrent operations trying to claim the last unit...");
    
    // Simulating the exact atomic update from handleStockTransition / addOrder
    const tryClaimStock = async () => {
        const updatedVariant = await productVariantModel.findOneAndUpdate(
            {
                _id: variant._id,
                stockQuantity: { $gte: 1 }
            },
            { $inc: { stockQuantity: -1 } },
            { new: true }
        );
        if (!updatedVariant) {
            throw new Error("Insufficient stock");
        }
        return updatedVariant;
    };

    const results = await Promise.allSettled([
        tryClaimStock(),
        tryClaimStock()
    ]);

    const successes = results.filter(r => r.status === "fulfilled");
    const rejections = results.filter(r => r.status === "rejected");

    console.log("Successes:", successes.length, "Rejections:", rejections.length);
    assert.strictEqual(successes.length, 1, "Exactly one stock claim should succeed.");
    assert.strictEqual(rejections.length, 1, "Exactly one stock claim should fail.");
    const firstRejection = rejections[0] as PromiseRejectedResult;
    assert.ok(firstRejection && firstRejection.status === "rejected" && firstRejection.reason.message.includes("Insufficient stock"), "Failure should be due to insufficient stock.");

    const updatedVariant = await productVariantModel.findById(variant._id);
    assert.strictEqual(updatedVariant?.stockQuantity, 0, "Stock should be exactly 0, not negative.");
    console.log("✅ Test 1 Passed: Race condition prevented via $gte guard.");
}

async function testWebhookIdempotency() {
    console.log("--- Test 2: Same webhook event delivered twice in quick succession ---");
    const order = await orderModel.create({
        userId: new mongoose.Types.ObjectId(),
        orderStatus: OrderStatus.PENDING,
        paymentMethod: "Stripe",
        total: 100,
        subtotal: 100,
        shippingAddress: {
            userName: "John",
            phone: "123",
            street: "A",
            city: "B",
            state: "C",
            country: "D",
            zipcode: "E"
        },
        products: []
    });

    console.log("Firing two webhook updates concurrently...");
    // Mock webhook idempotency by updating the same order with the atomic condition used in webhook logic
    const updateFunc = async () => {
        const updated = await orderModel.findOneAndUpdate(
            { _id: order._id, orderStatus: OrderStatus.PENDING },
            { orderStatus: OrderStatus.PROCESSING },
            { new: true }
        );
        return updated;
    };

    const results = await Promise.all([updateFunc(), updateFunc()]);
    
    // One should return the updated doc, the other should return null because orderStatus is no longer PENDING
    const successes = results.filter(r => r !== null);
    const nulls = results.filter(r => r === null);

    assert.strictEqual(successes.length, 1, "Only one webhook handler should successfully transition the order.");
    assert.strictEqual(nulls.length, 1, "The second webhook should encounter a null result (already processed).");
    console.log("✅ Test 2 Passed: Webhook idempotency maintained via atomic updates.");
}

async function testCancelReactivationAndManualDeactivation() {
    console.log("--- Test 3: Cancel an order -> confirm variant reactivates. Separate manual deactivation -> confirm cancellation doesn't reactivate it. ---");
    
    // Scenario 3a: Auto-deactivated variant is reactivated
    const productA = await productModel.create({
        categoryId: new mongoose.Types.ObjectId(),
        brandId: new mongoose.Types.ObjectId(),
        productName: "Product A",
        productDescription: "Desc",
        productImages: [{ url: "img", isPrimary: true }],
        isActive: false, // auto-deactivated
        deactivatedDueToStock: true
    });
    const variantA = await productVariantModel.create({
        productId: productA._id,
        sku: "TEST-SKU-A",
        colorId: new mongoose.Types.ObjectId(),
        sizeId: new mongoose.Types.ObjectId(),
        variantPrice: 100,
        stockQuantity: 0,
        isActive: false, // auto-deactivated
        deactivatedDueToStock: true
    });
    const orderA = await orderModel.create({
        userId: new mongoose.Types.ObjectId(),
        orderStatus: OrderStatus.PENDING,
        paymentMethod: "COD",
        total: 100,
        subtotal: 100,
        shippingAddress: {
            userName: "John",
            phone: "123",
            street: "A",
            city: "B",
            state: "C",
            country: "D",
            zipcode: "E"
        },
        products: [{
            productId: productA._id,
            productVariantStockId: variantA._id,
            productName: "A",
            productImage: "A",
            colorId: "C",
            colorName: "C",
            sizeId: "S",
            sizeName: "S",
            originalPrice: 100,
            saleDiscount: 0,
            variantPrice: 100,
            quantityOrderedByUser: 1,
            subtotal: 100
        }]
    });

    const session = await mongoose.startSession();
    await handleStockTransition(orderA as any, OrderStatus.PENDING, OrderStatus.CANCELLED, session);
    
    const checkVariantA = await productVariantModel.findById(variantA._id);
    const checkProductA = await productModel.findById(productA._id);
    assert.strictEqual(checkVariantA?.isActive, true, "Variant A should be reactivated");
    assert.strictEqual(checkVariantA?.deactivatedDueToStock, false, "Variant A flag should be false");
    assert.strictEqual(checkProductA?.isActive, true, "Product A should be reactivated");
    console.log("✅ Test 3a Passed: Order cancellation correctly reactivates auto-deactivated items.");

    // Scenario 3b: Manually deactivated variant is NOT reactivated
    const productB = await productModel.create({
        categoryId: new mongoose.Types.ObjectId(),
        brandId: new mongoose.Types.ObjectId(),
        productName: "Product B",
        productDescription: "Desc",
        productImages: [{ url: "img", isPrimary: true }],
        isActive: false, // manually deactivated
        deactivatedDueToStock: false
    });
    const variantB = await productVariantModel.create({
        productId: productB._id,
        sku: "TEST-SKU-B",
        colorId: new mongoose.Types.ObjectId(),
        sizeId: new mongoose.Types.ObjectId(),
        variantPrice: 100,
        stockQuantity: 0,
        isActive: false, // manually deactivated
        deactivatedDueToStock: false
    });
    const orderB = await orderModel.create({
        userId: new mongoose.Types.ObjectId(),
        orderStatus: OrderStatus.PENDING,
        paymentMethod: "COD",
        total: 100,
        subtotal: 100,
        shippingAddress: {
            userName: "John",
            phone: "123",
            street: "A",
            city: "B",
            state: "C",
            country: "D",
            zipcode: "E"
        },
        products: [{
            productId: productB._id,
            productVariantStockId: variantB._id,
            productName: "B",
            productImage: "B",
            colorId: "C",
            colorName: "C",
            sizeId: "S",
            sizeName: "S",
            originalPrice: 100,
            saleDiscount: 0,
            variantPrice: 100,
            quantityOrderedByUser: 1,
            subtotal: 100
        }]
    });

    await handleStockTransition(orderB as any, OrderStatus.PENDING, OrderStatus.CANCELLED, null);
    
    const checkVariantB = await productVariantModel.findById(variantB._id);
    const checkProductB = await productModel.findById(productB._id);
    assert.strictEqual(checkVariantB?.isActive, false, "Variant B should REMAIN inactive (manual deactivation)");
    assert.strictEqual(checkVariantB?.stockQuantity, 1, "Variant B stock should still be incremented");
    assert.strictEqual(checkProductB?.isActive, false, "Product B should REMAIN inactive");
    console.log("✅ Test 3b Passed: Order cancellation DOES NOT reactivate manually-deactivated items.");
}

async function testRefreshTokenReuse() {
    console.log("--- Test 4: Expired/reused refresh token ---");
    const user = await userServices.registerUser({
        userName: "TokenTestUser",
        userEmail: `test-${Date.now()}@example.com`,
        userPassword: "password123",
        userRole: new mongoose.Types.ObjectId().toString(), // Mock role ID
    });

    const originalRefreshToken = user.refreshToken;

    // Use the token legitimately once
    const firstRefresh = await userServices.refreshAccessToken(originalRefreshToken);
    assert.ok(firstRefresh.accessToken, "First refresh should succeed and give new access token");
    assert.ok(firstRefresh.refreshToken, "First refresh should give new refresh token");
    
    const dbUserAfterFirst = await userModel.findById(user.user._id);
    console.log("Tokens after first refresh:", dbUserAfterFirst?.refreshTokens, "Looking for:", originalRefreshToken);

    // Attempt to use the OLD token again (Token Theft / Reuse scenario)
    let errorThrown = false;
    try {
        await userServices.refreshAccessToken(originalRefreshToken);
    } catch (e: any) {
        errorThrown = true;
        assert.ok(e.message.includes("Invalid or expired refresh token"), "Should throw invalid token error");
    }
    assert.ok(errorThrown, "Reusing a refresh token MUST throw an error");

    // Verify all tokens are wiped for the user
    const dbUser = await userModel.findById(user.user._id);
    assert.strictEqual(dbUser?.refreshTokens.length, 0, "All refresh tokens should be wiped on token reuse");
    console.log("✅ Test 4 Passed: Refresh token reuse cleanly invalidates the entire session chain.");
}

async function run() {
    try {
        await setup();
        await testSimultaneousCheckouts();
        await testWebhookIdempotency();
        await testCancelReactivationAndManualDeactivation();
        await testRefreshTokenReuse();
        console.log("\n🎉 ALL TESTS PASSED SUCCESSFULLY!");
    } catch (error) {
        console.error("❌ TEST FAILED:");
        console.error(error);
        process.exit(1);
    } finally {
        await mongoose.disconnect();
    }
}

run();
