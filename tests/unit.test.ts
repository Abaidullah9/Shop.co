process.env.NODE_ENV = "test";

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import { app, allowedOrigins, isAllowedOrigin } from "../src/server";
import {
    escapeRegex,
    parsePagination,
    hashToken,
    calculateBestSaleDiscount,
    validateObjectId,
} from "../src/utils/helper/helper.functions";
import { isInactiveOrderStatus } from "../src/utils/helper/service.helpers";
import { resolveKeepAliveHealthUrl, pingHealthEndpoint } from "../src/utils/cron/keepAliveCron";
import { validateResource } from "../src/middlewares/validateResource";
import { ApplyOnType, DiscountType, OrderStatus } from "../src/utils/helper/constants/enum";
import { COD_PAYMENT_TRANSITIONS, ORDER_TRANSITIONS, isCodPaymentMethod } from "../shared/src/types";
import {
    updateShippingAddressSchema,
    validateCouponSchema,
    objectIdParamSchema,
    updateOrderStatusSchema,
    updateOrderPaymentStatusSchema,
    updateUserRoleSchema,
} from "../shared/src/schemas";

describe("Security & Server Hardening", () => {
    it("GET / returns 200 OK for startup probes", async () => {
        const res = await request(app).get("/");
        assert.equal(res.status, 200);
        assert.equal(res.body.status, "ok");
    });

    it("GET /health returns 200 OK with database status", async () => {
        const res = await request(app).get("/health");
        assert.equal(res.status, 200);
        assert.equal(res.body.status, "ok");
        assert.ok(typeof res.body.database === "string");
    });

    it("GET /api/seed is removed and returns 404", async () => {
        const res = await request(app).get("/api/seed");
        assert.equal(res.status, 404);
        assert.equal(res.body.success, false);
    });

    it("CORS blocks untrusted *.vercel.app origins and unrelated team previews", async () => {
        const res = await request(app).get("/health").set("Origin", "https://attacker-evil.vercel.app");
        assert.equal(res.status, 403);
        assert.equal(res.body.success, false);

        assert.equal(isAllowedOrigin("https://other-app-abaidullah9s-projects.vercel.app"), false);
        const unrelated = await request(app)
            .get("/health")
            .set("Origin", "https://other-app-abaidullah9s-projects.vercel.app");
        assert.equal(unrelated.status, 403);
    });

    it("CORS allows scoped Shop.co Vercel preview origins", async () => {
        const previewOrigin = "https://shop-6n6arb8jk-abaidullah9s-projects.vercel.app";
        assert.equal(isAllowedOrigin(previewOrigin), true);
        const res = await request(app).get("/health").set("Origin", previewOrigin);
        assert.equal(res.status, 200);
        assert.equal(res.headers["access-control-allow-origin"], previewOrigin);
    });

    it("CORS allows configured production frontend origin", async () => {
        assert.ok(allowedOrigins.has("https://shop-co-rust-phi.vercel.app"));
        const res = await request(app).get("/health").set("Origin", "https://shop-co-rust-phi.vercel.app");
        assert.equal(res.status, 200);
        assert.equal(res.headers["access-control-allow-origin"], "https://shop-co-rust-phi.vercel.app");
    });

    it("Rejects invalid MongoDB ObjectId params with 400 (never 500)", async () => {
        const res = await request(app).get("/api/products/not-a-valid-object-id");
        assert.equal(res.status, 400);
        assert.equal(res.body.success, false);
    });

    it("Rejects NoSQL operator objects on POST /api/coupons/validate", async () => {
        const res = await request(app)
            .post("/api/coupons/validate")
            .send({ couponCode: { $ne: null }, cartSubtotal: 100 });
        assert.equal(res.status, 400);
        assert.equal(res.body.success, false);
    });
});

describe("Validation Middleware (Mass Assignment Protection)", () => {
    it("strips unknown/privileged fields from req.body before reaching handler", async () => {
        const testApp = express();
        testApp.use(express.json());
        testApp.put(
            "/addresses/:_id",
            validateResource(updateShippingAddressSchema),
            (req, res) => {
                res.status(200).json({ body: req.body, params: req.params });
            }
        );

        const validId = "507f1f77bcf86cd799439011";
        const res = await request(testApp)
            .put(`/addresses/${validId}`)
            .send({
                street: "123 Main St",
                userId: "507f1f77bcf86cd799439099",
                isAdmin: true,
            });

        assert.equal(res.status, 200);
        assert.equal(res.body.body.street, "123 Main St");
        assert.equal(res.body.body.userId, undefined);
        assert.equal(res.body.body.isAdmin, undefined);
    });

    it("updateOrderStatusSchema accepts 'returned' status", () => {
        const parsed = updateOrderStatusSchema.safeParse({
            params: { _id: "507f1f77bcf86cd799439011" },
            body: { orderStatus: "returned" },
        });
        assert.equal(parsed.success, true);
    });

    it("objectIdParamSchema rejects malformed IDs", () => {
        const parsed = objectIdParamSchema.safeParse({ params: { _id: "bad-id" } });
        assert.equal(parsed.success, false);
    });

    it("validateCouponSchema validates couponCode as string", () => {
        assert.equal(
            validateCouponSchema.safeParse({ body: { couponCode: "SAVE20", cartSubtotal: 50 } }).success,
            true
        );
        assert.equal(
            validateCouponSchema.safeParse({ body: { couponCode: { $ne: "" }, cartSubtotal: 50 } }).success,
            false
        );
    });
});

describe("Core Helper Utilities & Business Logic", () => {
    it("escapeRegex neutralizes regex metacharacters", () => {
        const escaped = escapeRegex("shirt (XL)+ [2026]* $10.^?");
        assert.doesNotThrow(() => new RegExp(escaped, "i"));
        assert.equal(new RegExp(`^${escaped}$`).test("shirt (XL)+ [2026]* $10.^?"), true);
        assert.equal(new RegExp(`^${escaped}$`).test("shirt XL 2026 10"), false);
    });

    it("parsePagination clamps negative pages and excessive limits", () => {
        assert.deepEqual(parsePagination("-5", "9999", 10, 100), { page: 1, limit: 100, skip: 0 });
        assert.deepEqual(parsePagination("3", "20", 10, 100), { page: 3, limit: 20, skip: 40 });
        assert.deepEqual(parsePagination(undefined, undefined, 10, 100), { page: 1, limit: 10, skip: 0 });
    });

    it("hashToken hashes deterministically using SHA-256", () => {
        const raw = "sample-refresh-token";
        const digest1 = hashToken(raw);
        const digest2 = hashToken(raw);
        assert.equal(digest1, digest2);
        assert.notEqual(digest1, raw);
        assert.equal(digest1.length, 64);
    });

    it("validateObjectId throws AppError on invalid ID and succeeds on valid ID", () => {
        assert.doesNotThrow(() => validateObjectId("507f1f77bcf86cd799439011"));
        assert.throws(() => validateObjectId("invalid-id"), /Invalid ID format/);
    });

    it("calculateBestSaleDiscount handles populated category objects and picks best discount", () => {
        const product = {
            _id: "507f1f77bcf86cd799439011",
            categoryId: { _id: "507f1f77bcf86cd799439022", categoryName: "Shirts" },
            brandId: "507f1f77bcf86cd799439033",
        };
        const sales = [
            {
                applyOn: ApplyOnType.EVERYTHING,
                discountType: DiscountType.PERCENTAGE,
                discountValue: 10,
            },
            {
                applyOn: ApplyOnType.CATEGORY,
                categoryIds: ["507f1f77bcf86cd799439022"],
                discountType: DiscountType.PERCENTAGE,
                discountValue: 25,
            },
        ];

        const result = calculateBestSaleDiscount(100, product, sales);
        assert.equal(result.finalPrice, 75);
        assert.equal(result.discountAmount, 25);
        assert.equal(result.discountPercentage, 25);
    });

    it("ORDER_TRANSITIONS & isInactiveOrderStatus prevent illegal/double-restock transitions", () => {
        assert.equal(ORDER_TRANSITIONS.delivered.includes("cancelled"), false);
        assert.equal(ORDER_TRANSITIONS.delivered.includes("returned"), true);
        assert.deepEqual(ORDER_TRANSITIONS.cancelled, []);
        assert.deepEqual(ORDER_TRANSITIONS.returned, []);
        assert.equal(isInactiveOrderStatus(OrderStatus.CANCELLED), true);
        assert.equal(isInactiveOrderStatus(OrderStatus.RETURNED), true);
        assert.equal(isInactiveOrderStatus(OrderStatus.DELIVERED), false);
    });

    it("COD_PAYMENT_TRANSITIONS, isCodPaymentMethod, and updateOrderPaymentStatusSchema validate COD payment updates", () => {
        assert.equal(isCodPaymentMethod("COD"), true);
        assert.equal(isCodPaymentMethod("Cash on Delivery"), true);
        assert.equal(isCodPaymentMethod("Stripe"), false);

        assert.deepEqual(COD_PAYMENT_TRANSITIONS.pending, ["paid", "failed"]);
        assert.deepEqual(COD_PAYMENT_TRANSITIONS.paid, ["refunded"]);
        assert.deepEqual(COD_PAYMENT_TRANSITIONS.refunded, []);

        const valid = updateOrderPaymentStatusSchema.safeParse({
            params: { _id: "507f1f77bcf86cd799439011" },
            body: { paymentStatus: "paid" },
        });
        assert.equal(valid.success, true);

        const invalid = updateOrderPaymentStatusSchema.safeParse({
            params: { _id: "507f1f77bcf86cd799439011" },
            body: { paymentStatus: "completed" },
        });
        assert.equal(invalid.success, false);
    });

    it("updateUserRoleSchema validates MongoDB ObjectIds for user and role", () => {
        const valid = updateUserRoleSchema.safeParse({
            params: { _id: "6a65dd400c0d9ef74ce7cf4d" },
            body: { userRole: "6a65dd3f0c0d9ef74ce7cf4b" },
        });
        assert.equal(valid.success, true);

        const invalidId = updateUserRoleSchema.safeParse({
            params: { _id: "not-valid" },
            body: { userRole: "6a65dd3f0c0d9ef74ce7cf4b" },
        });
        assert.equal(invalidId.success, false);

        const missingRole = updateUserRoleSchema.safeParse({
            params: { _id: "6a65dd400c0d9ef74ce7cf4d" },
            body: {},
        });
        assert.equal(missingRole.success, false);
    });

    it("resolveKeepAliveHealthUrl normalizes valid URLs and rejects invalid ones", () => {
        assert.equal(
            resolveKeepAliveHealthUrl("https://shop-co-api.onrender.com"),
            "https://shop-co-api.onrender.com/health"
        );
        assert.equal(
            resolveKeepAliveHealthUrl("https://shop-co-api.onrender.com/health/"),
            "https://shop-co-api.onrender.com/health"
        );
        assert.equal(resolveKeepAliveHealthUrl("javascript:alert(1)"), null);
        assert.equal(resolveKeepAliveHealthUrl(""), null);
    });

    it("pingHealthEndpoint reports success and handles errors without throwing", async () => {
        const okRes = await pingHealthEndpoint("https://example.com/health", (async () =>
            new Response(JSON.stringify({ status: "ok" }), { status: 200 })) as unknown as typeof fetch);
        assert.equal(okRes.ok, true);
        assert.equal(okRes.status, 200);

        const errRes = await pingHealthEndpoint("https://example.com/health", (async () => {
            throw new Error("Network down");
        }) as unknown as typeof fetch);
        assert.equal(errRes.ok, false);
    });
});
