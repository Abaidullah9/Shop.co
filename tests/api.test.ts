/**
 * Comprehensive API Endpoint Tests
 * Tests all major admin and user API endpoints for correctness.
 * Run with: npx tsx tests/api.test.ts
 */
import "dotenv/config";
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy";
process.env.NODE_ENV = "test";

import { execSync } from "child_process";
import request from "supertest";
import mongoose from "mongoose";
import { app } from "../src/server";
import userModel from "../src/models/user.model";
import roleModel from "../src/models/role.model";
import productModel from "../src/models/product.model";
import productVariantModel from "../src/models/productVariant.model";
import orderModel from "../src/models/order.model";
import couponModel from "../src/models/coupon.model";
import saleModel from "../src/models/sale.model";
import categoryModel from "../src/models/category.model";
import brandModel from "../src/models/brand.model";
import colorModel from "../src/models/color.model";
import sizeModel from "../src/models/size.model";
import shippingAddressModel from "../src/models/shippingAddress.model";
import { OrderStatus, DiscountType, ApplyOnType, CouponType } from "../src/utils/helper/constants/enum";

// No need to mock mongoose.startSession — the executeTransaction helper
// already catches the replica-set error on standalone MongoDB and falls
// back to running the callback without a transaction wrapper.

// Require an isolated test database — NEVER wipe production MONGO_URI
const TEST_DB = process.env.MONGO_URI_TEST;
if (!TEST_DB || !TEST_DB.toLowerCase().includes("test")) {
  console.error("Refusing to run destructive API tests: set MONGO_URI_TEST to a dedicated test database URI containing 'test'.");
  process.exit(1);
}

interface TestUser {
  token?: string;
  refreshToken?: string;
  _id?: string;
  email: string;
  password: string;
}

interface TestAdmin extends TestUser {}
interface TestCustomer extends TestUser {}

const admin: TestAdmin = { email: `admin-${Date.now()}@test.com`, password: "Admin123!" };
const customer: TestCustomer = { email: `cust-${Date.now()}@test.com`, password: "Cust123!" };

let testCategoryId: string;
let testBrandId: string;
let testColorId: string;
let testSizeId: string;
let testProductId: string;
let testVariantId: string;
let testOrderId: string;
let testCouponId: string;
let testSaleId: string;
let testAddressId: string;

async function setupRoles() {
  // Create roles needed for tests
  const adminRole = await roleModel.findOne({ roleName: "Admin" });
  if (!adminRole) await roleModel.create({ roleName: "Admin", roleAction: [] });
  const customerRole = await roleModel.findOne({ roleName: "Customer" });
  if (!customerRole) await roleModel.create({ roleName: "Customer", roleAction: [] });
}

async function loginAs(user: TestUser) {
  const res = await request(app)
    .post("/api/users/login")
    .send({ userEmail: user.email, userPassword: user.password, loginType: "Customer" });
  if (res.status === 200) {
    const cookies = res.headers["set-cookie"];
    if (cookies) {
      const accessCookie = Array.isArray(cookies) ? cookies.find((c: string) => c.startsWith("accessToken=")) : null;
      if (accessCookie) user.token = accessCookie.split(";")[0]?.split("=")[1];
    }
    user._id = res.body.data?.user?._id;
  }
}

async function loginAsAdmin(user: TestUser) {
  const res = await request(app)
    .post("/api/users/login")
    .send({ userEmail: user.email, userPassword: user.password, loginType: "Admin" });
  if (res.status === 200) {
    const cookies = res.headers["set-cookie"];
    if (cookies) {
      const accessCookie = Array.isArray(cookies) ? cookies.find((c: string) => c.startsWith("accessToken=")) : null;
      if (accessCookie) user.token = accessCookie.split(";")[0]?.split("=")[1];
    }
    user._id = res.body.data?.user?._id;
  }
}

// ============================================================
// TEST SUITE
// ============================================================
async function runTests() {
  console.log("\n🔷 CONNECTING TO TEST DB...");
  // Disconnect any existing connection first (e.g. from seed scripts)
  await mongoose.disconnect().catch(() => {});
  await mongoose.connect(TEST_DB);
  console.log("✅ Connected to test DB");

  // Clean up any leftover data
  await Promise.all([
    userModel.deleteMany({}),
    roleModel.deleteMany({}),
    productModel.deleteMany({}),
    productVariantModel.deleteMany({}),
    orderModel.deleteMany({}),
    couponModel.deleteMany({}),
    saleModel.deleteMany({}),
    categoryModel.deleteMany({}),
    brandModel.deleteMany({}),
    colorModel.deleteMany({}),
    sizeModel.deleteMany({}),
    shippingAddressModel.deleteMany({}),
  ]);

  await setupRoles();

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, name: string) {
    if (condition) { passed++; console.log(`  ✅ ${name}`); }
    else { failed++; console.error(`  ❌ ${name}`); }
  }

  try {
    // ============================================================
    // 1. USER REGISTRATION
    // ============================================================
    console.log("\n📦 TEST GROUP 1: User Registration & Auth");

    let res = await request(app)
      .post("/api/users")
      .send({ userName: "Admin User", userEmail: admin.email, userPassword: admin.password });

    assert(res.status === 201, `Register admin: returns 201`);
    assert(res.body.success === true, "Register admin: success=true");
    assert(res.body.data?.userName === "Admin User", "Register admin: correct userName");

    // Promote admin user to Admin role
    admin._id = res.body.data?._id;
    const adminRole = await roleModel.findOne({ roleName: "Admin" });
    if (adminRole && admin._id) {
      await userModel.findByIdAndUpdate(admin._id, { userRole: adminRole._id });
    }

    res = await request(app)
      .post("/api/users")
      .send({ userName: "Test Customer", userEmail: customer.email, userPassword: customer.password });

    assert(res.status === 201, `Register customer: returns 201`);
    customer._id = res.body.data?._id;

    // Duplicate registration
    res = await request(app)
      .post("/api/users")
      .send({ userName: "Another", userEmail: admin.email, userPassword: "Test123!" });

    assert(res.status === 400, "Duplicate email: returns 400");

    // ============================================================
    // 2. USER LOGIN
    // ============================================================
    console.log("\n📦 TEST GROUP 2: User Login");

    await loginAsAdmin(admin);
    assert(!!admin.token, "Admin login: received token");

    await loginAs(customer);
    assert(!!customer.token, "Customer login: received token");

    // Wrong password
    res = await request(app)
      .post("/api/users/login")
      .send({ userEmail: customer.email, userPassword: "wrongpassword" });
    assert(res.status === 401, "Wrong password: returns 401");

    // Non-existent user
    res = await request(app)
      .post("/api/users/login")
      .send({ userEmail: "nobody@test.com", userPassword: "Test123!" });
    assert(res.status === 404, "Non-existent user: returns 404");

    // ============================================================
    // 3. PROFILE ENDPOINT
    // ============================================================
    console.log("\n📦 TEST GROUP 3: User Profile");

    res = await request(app)
      .get("/api/users/profile")
      .set("Cookie", `accessToken=${customer.token}`);
    assert(res.status === 200, "Get profile: returns 200");
    assert(res.body.data?.userEmail === customer.email, "Get profile: correct email");

    // Unauthenticated
    res = await request(app).get("/api/users/profile");
    assert(res.status === 401, "Get profile without auth: returns 401");

    // Update profile
    res = await request(app)
      .put(`/api/users/${customer._id}`)
      .set("Cookie", `accessToken=${customer.token}`)
      .send({ userName: "Updated Customer", phoneNumber: "+1234567890" });
    assert(res.status === 200, "Update profile: returns 200");
    assert(res.body.data?.userName === "Updated Customer", "Update profile: name changed");

    // ============================================================
    // 4. ATTRIBUTES (Categories, Brands, Colors, Sizes)
    // ============================================================
    console.log("\n📦 TEST GROUP 4: Store Attributes");

    res = await request(app)
      .post("/api/categories")
      .set("Cookie", `accessToken=${admin.token}`)
      .send({ categoryName: "Test Category", categoryImage: "https://placehold.co/100" });
    assert(res.status === 201, "Create category: returns 201");
    testCategoryId = res.body.data?._id;

    res = await request(app)
      .post("/api/brands")
      .set("Cookie", `accessToken=${admin.token}`)
      .send({ brandName: "Test Brand" });
    assert(res.status === 201, "Create brand: returns 201");
    testBrandId = res.body.data?._id;

    res = await request(app)
      .post("/api/colors")
      .set("Cookie", `accessToken=${admin.token}`)
      .send({ productColorName: "Red", hexCode: "#FF0000" });
    assert(res.status === 201, "Create color: returns 201");
    testColorId = res.body.data?._id;

    res = await request(app)
      .post("/api/sizes")
      .set("Cookie", `accessToken=${admin.token}`)
      .send({ sizeName: "M" });
    assert(res.status === 201, "Create size: returns 201");
    testSizeId = res.body.data?._id;

    // Non-admin cannot create attributes
    res = await request(app)
      .post("/api/categories")
      .set("Cookie", `accessToken=${customer.token}`)
      .send({ categoryName: "Hacked Category", categoryImage: "https://placehold.co/100" });
    assert(res.status === 403, "Non-admin create category: returns 403");

    // Get all categories (public)
    res = await request(app).get("/api/categories");
    assert(res.status === 200, "Get categories: returns 200");
    assert(Array.isArray(res.body.data), "Get categories: returns array");

    // ============================================================
    // 5. PRODUCTS
    // ============================================================
    console.log("\n📦 TEST GROUP 5: Products");

    res = await request(app)
      .post("/api/products")
      .set("Cookie", `accessToken=${admin.token}`)
      .send({
        productName: "Test T-Shirt",
        productDescription: "A comfortable cotton t-shirt",
        categoryId: testCategoryId,
        brandId: testBrandId,
      });
    assert(res.status === 201, "Create product: returns 201");
    testProductId = res.body.data?._id;

    // Get all products
    res = await request(app).get("/api/products");
    assert(res.status === 200, "Get all products: returns 200");
    assert(res.body.data?.totalItems >= 1, "Get all products: at least 1 product");

    // Get single product
    res = await request(app).get(`/api/products/${testProductId}`);
    assert(res.status === 200, "Get product by ID: returns 200");
    assert(res.body.data?.productName === "Test T-Shirt", "Get product: correct name");

    // Toggle product status
    res = await request(app)
      .patch(`/api/products/${testProductId}/status`)
      .set("Cookie", `accessToken=${admin.token}`)
      .send({ status: false });
    assert(res.status === 200, "Toggle product inactive: returns 200");

    // Non-admin cannot toggle
    res = await request(app)
      .patch(`/api/products/${testProductId}/status`)
      .set("Cookie", `accessToken=${customer.token}`)
      .send({ status: true });
    assert(res.status === 403, "Non-admin toggle product: returns 403");

    // Re-activate for further tests
    await request(app)
      .patch(`/api/products/${testProductId}/status`)
      .set("Cookie", `accessToken=${admin.token}`)
      .send({ status: true });

    // Edit product
    res = await request(app)
      .put(`/api/products/${testProductId}`)
      .set("Cookie", `accessToken=${admin.token}`)
      .send({ productName: "Updated T-Shirt" });
    assert(res.status === 200, "Update product: returns 200");

    // Delete product
    res = await request(app)
      .delete(`/api/products/${testProductId}`)
      .set("Cookie", `accessToken=${admin.token}`);
    assert(res.status === 200, "Delete product: returns 200");

    // Re-create for variant tests
    res = await request(app)
      .post("/api/products")
      .set("Cookie", `accessToken=${admin.token}`)
      .send({
        productName: "Variant Test Product",
        productDescription: "Testing variants",
        categoryId: testCategoryId,
        brandId: testBrandId,
      });
    testProductId = res.body.data?._id;

    // Update product with images so cart/order creation works
    if (testProductId) {
      // The productImages field is optional when creating via API but required by cart service.
      // Since multer/Cloudinary isn't available in tests, set images directly.
      await productModel.findByIdAndUpdate(testProductId, {
        productImages: [{ url: "https://placehold.co/600", isPrimary: true }]
      });
    }

    // ============================================================
    // 6. PRODUCT VARIANTS
    // ============================================================
    console.log("\n📦 TEST GROUP 6: Product Variants");

    res = await request(app)
      .post("/api/productVariants")
      .set("Cookie", `accessToken=${admin.token}`)
      .send({
        productId: testProductId,
        colorId: testColorId,
        sizeId: testSizeId,
        sku: `TSHIRT-RED-M-${Date.now()}`,
        variantPrice: 29.99,
        stockQuantity: 100,
      });
    assert(res.status === 201, "Create variant: returns 201");
    testVariantId = res.body.data?._id;

    // Duplicate SKU
    res = await request(app)
      .post("/api/productVariants")
      .set("Cookie", `accessToken=${admin.token}`)
      .send({
        productId: testProductId,
        colorId: testColorId,
        sizeId: testSizeId,
        sku: res.body.data?.sku,
        variantPrice: 29.99,
        stockQuantity: 50,
      });
    assert(res.status >= 400, "Duplicate SKU: returns error");

    // Update variant stock
    res = await request(app)
      .put(`/api/productVariants/${testVariantId}`)
      .set("Cookie", `accessToken=${admin.token}`)
      .send({ stockQuantity: 200 });
    assert(res.status === 200, "Update variant stock: returns 200");
    assert(res.body.data?.stockQuantity === 200, "Update variant: stock changed");

    // Toggle variant status
    res = await request(app)
      .patch(`/api/productVariants/${testVariantId}/status`)
      .set("Cookie", `accessToken=${admin.token}`)
      .send({ status: false });
    assert(res.status === 200, "Toggle variant inactive: returns 200");

    // Re-activate
    await request(app)
      .patch(`/api/productVariants/${testVariantId}/status`)
      .set("Cookie", `accessToken=${admin.token}`)
      .send({ status: true });

    // ============================================================
    // 7. SHIPPING ADDRESSES
    // ============================================================
    console.log("\n📦 TEST GROUP 7: Shipping Addresses");

    res = await request(app)
      .post("/api/shipping-addresses")
      .set("Cookie", `accessToken=${customer.token}`)
      .send({
        street: "123 Main St",
        city: "New York",
        state: "NY",
        zipcode: "10001",
        country: "USA",
        phone: "+15551234567",
        isDefault: true,
      });
    assert(res.status === 201, "Create address: returns 201");
    testAddressId = res.body.data?._id;

    res = await request(app)
      .get("/api/shipping-addresses")
      .set("Cookie", `accessToken=${customer.token}`);
    assert(res.status === 200, "Get addresses: returns 200");
    assert(Array.isArray(res.body.data), "Get addresses: returns array");

    // ============================================================
    // 8. COUPONS
    // ============================================================
    console.log("\n📦 TEST GROUP 8: Coupons");

    res = await request(app)
      .post("/api/coupons")
      .set("Cookie", `accessToken=${admin.token}`)
      .send({
        couponCode: "TEST20",
        couponType: CouponType.PERCENTAGE,
        discount: 20,
        minAmount: 50,
        usageLimit: 100,
        startDate: new Date(Date.now() - 86400000).toISOString(),
        expiryDate: new Date(Date.now() + 86400000 * 30).toISOString(),
      });
    assert(res.status === 201, "Create coupon: returns 201");
    testCouponId = res.body.data?._id;

    // Validate coupon
    res = await request(app)
      .post("/api/coupons/validate")
      .set("Cookie", `accessToken=${customer.token}`)
      .send({ couponCode: "TEST20", cartSubtotal: 100 });
    assert(res.status === 200, "Validate coupon: returns 200");
    assert(res.body.data?.totalDiscount === 20, "Validate coupon: 20% of 100 = 20");

    // Invalid coupon
    res = await request(app)
      .post("/api/coupons/validate")
      .send({ couponCode: "INVALID", cartSubtotal: 100 });
    assert(res.status === 400, "Invalid coupon: returns 400");

    // Toggle coupon status
    res = await request(app)
      .patch(`/api/coupons/${testCouponId}/status`)
      .set("Cookie", `accessToken=${admin.token}`)
      .send({ status: false });
    assert(res.status === 200, "Toggle coupon inactive: returns 200");

    await request(app)
      .patch(`/api/coupons/${testCouponId}/status`)
      .set("Cookie", `accessToken=${admin.token}`)
      .send({ status: true });

    // ============================================================
    // 9. SALES
    // ============================================================
    console.log("\n📦 TEST GROUP 9: Sales & Promotions");

    res = await request(app)
      .post("/api/sales")
      .set("Cookie", `accessToken=${admin.token}`)
      .send({
        saleName: "Summer Sale",
        saleDescription: "20% off everything",
        discountType: DiscountType.PERCENTAGE,
        discountValue: 20,
        applyOn: ApplyOnType.EVERYTHING,
        startDate: new Date(Date.now() - 86400000).toISOString(),
        endDate: new Date(Date.now() + 86400000 * 30).toISOString(),
      });
    assert(res.status === 201, "Create sale: returns 201");
    testSaleId = res.body.data?._id;

    res = await request(app)
      .get("/api/sales")
      .set("Cookie", `accessToken=${admin.token}`);
    assert(res.status === 200, "Get all sales: returns 200");

    // Toggle sale status
    res = await request(app)
      .patch(`/api/sales/${testSaleId}/status`)
      .set("Cookie", `accessToken=${admin.token}`)
      .send({ status: false });
    assert(res.status === 200, "Toggle sale inactive: returns 200");

    // ============================================================
    // 10. CART & ORDERS
    // ============================================================
    console.log("\n📦 TEST GROUP 10: Cart & Orders");

    // Add to cart (via simplified variantId + quantity format)
    res = await request(app)
      .post("/api/carts")
      .set("Cookie", `accessToken=${customer.token}`)
      .send({ variantId: testVariantId, quantity: 2 });
    assert(res.status === 201, "Add to cart: returns 201");

    // Get cart
    res = await request(app)
      .get("/api/carts/cart")
      .set("Cookie", `accessToken=${customer.token}`);
    assert(res.status === 200, "Get cart: returns 200");
    assert(res.body.data?.products?.length >= 1, "Get cart: has products");

    // Create order (COD)
    res = await request(app)
      .post("/api/orders")
      .set("Cookie", `accessToken=${customer.token}`)
      .send({
        paymentMethod: "COD",
        shippingAddress: {
          userName: "Test Customer",
          phone: "+15551234567",
          street: "123 Main St",
          city: "New York",
          state: "NY",
          country: "USA",
          zipcode: "10001",
        },
      });
    assert(res.status === 201, "Create order (COD): returns 201");
    testOrderId = res.body.data?._id;
    assert(!!testOrderId, "Create order: has _id");

    // Get my orders
    res = await request(app)
      .get("/api/orders/my-orders")
      .set("Cookie", `accessToken=${customer.token}`);
    assert(res.status === 200, "Get my orders: returns 200");
    assert(res.body.data?.length >= 1, "Get my orders: at least 1");

    // Get order by ID
    res = await request(app)
      .get(`/api/orders/${testOrderId}`)
      .set("Cookie", `accessToken=${customer.token}`);
    assert(res.status === 200, "Get order by ID: returns 200");

    // Admin can view any order
    res = await request(app)
      .get(`/api/orders/${testOrderId}`)
      .set("Cookie", `accessToken=${admin.token}`);
    assert(res.status === 200, "Admin get order by ID: returns 200");

    // Admin: get all orders
    res = await request(app)
      .get("/api/orders")
      .set("Cookie", `accessToken=${admin.token}`);
    assert(res.status === 200, "Admin get all orders: returns 200");
    assert(res.body.data?.orders?.length >= 1, "Admin get all orders: at least 1");

    // Update order status through the full valid chain: PENDING→PROCESSING→SHIPPED→DELIVERED
    res = await request(app)
      .patch(`/api/orders/${testOrderId}/status`)
      .set("Cookie", `accessToken=${admin.token}`)
      .send({ orderStatus: OrderStatus.PROCESSING });
    assert(res.status === 200, "Update order status to processing: returns 200");

    res = await request(app)
      .patch(`/api/orders/${testOrderId}/status`)
      .set("Cookie", `accessToken=${admin.token}`)
      .send({ orderStatus: OrderStatus.SHIPPED });
    assert(res.status === 200, "Update order status to shipped: returns 200");

    res = await request(app)
      .patch(`/api/orders/${testOrderId}/status`)
      .set("Cookie", `accessToken=${admin.token}`)
      .send({ orderStatus: OrderStatus.DELIVERED });
    assert(res.status === 200, "Update order status to delivered: returns 200");

    // Illegal state transition: delivered → pending
    res = await request(app)
      .patch(`/api/orders/${testOrderId}/status`)
      .set("Cookie", `accessToken=${admin.token}`)
      .send({ orderStatus: OrderStatus.PENDING });
    assert(res.status === 400, "Illegal status transition: returns 400");

    // Non-admin cannot update order status
    res = await request(app)
      .patch(`/api/orders/${testOrderId}/status`)
      .set("Cookie", `accessToken=${customer.token}`)
      .send({ orderStatus: OrderStatus.PROCESSING });
    assert(res.status === 403, "Non-admin update order status: returns 403");

    // ============================================================
    // 11. REVIEWS (order is now DELIVERED from the status chain above)
    // ============================================================
    console.log("\n📦 TEST GROUP 11: Reviews");

    // Verify order is in DELIVERED state before attempting review
    const orderBeforeReview = await orderModel.findById(testOrderId);
    if (orderBeforeReview) {
      assert(orderBeforeReview.orderStatus === OrderStatus.DELIVERED, "Order is in DELIVERED state for review");
      assert(orderBeforeReview.products.length > 0, "Order has products");
      // Confirm the productId in the order matches the test product
      const orderProductId = orderBeforeReview.products[0]?.productId?.toString();
      assert(orderProductId === testProductId, `Order productId (${orderProductId}) matches testProductId (${testProductId})`);
    } else {
      assert(false, "Order exists for review");
    }

    res = await request(app)
      .post("/api/reviews")
      .set("Cookie", `accessToken=${customer.token}`)
      .send({
        productId: testProductId,
        rating: 4,
        reviewDetail: "Great product!",
      });
    assert(res.status === 201, "Create review: returns 201");

    // Get product reviews
    res = await request(app)
      .get(`/api/reviews/reviewsbyproduct/${testProductId}`);
    assert(res.status === 200, "Get product reviews: returns 200");
    if (res.body.data) {
      assert(res.body.data.length >= 1, "Get product reviews: at least 1");
    }

    // ============================================================
    // 12. ADMIN USER MANAGEMENT
    // ============================================================
    console.log("\n📦 TEST GROUP 12: Admin User Management");

    res = await request(app)
      .get("/api/users")
      .set("Cookie", `accessToken=${admin.token}`);
    assert(res.status === 200, "Admin get all users: returns 200");
    assert(res.body.data?.users?.length >= 2, "Admin get all users: at least 2 users");

    // Toggle user status
    res = await request(app)
      .patch(`/api/users/${customer._id}/status`)
      .set("Cookie", `accessToken=${admin.token}`)
      .send({ status: false });
    assert(res.status === 200, "Toggle user inactive: returns 200");

    await request(app)
      .patch(`/api/users/${customer._id}/status`)
      .set("Cookie", `accessToken=${admin.token}`)
      .send({ status: true });

    // Non-admin cannot manage users
    res = await request(app)
      .get("/api/users")
      .set("Cookie", `accessToken=${customer.token}`);
    assert(res.status === 403, "Non-admin get all users: returns 403");

    // ============================================================
    // 13. HEALTH CHECK
    // ============================================================
    console.log("\n📦 TEST GROUP 13: Health Check");

    res = await request(app).get("/health");
    assert(res.status === 200, "Health check: returns 200");
    assert(res.body?.status === "ok", "Health check: status ok");

    // Non-existent route
    res = await request(app).get("/api/nonexistent");
    assert(res.status === 404, "Non-existent route: returns 404");

    // ============================================================
    // RESULTS
    // ============================================================
    console.log(`\n${"=".repeat(50)}`);
    console.log(`📊 TEST RESULTS: ${passed} passed, ${failed} failed, ${passed + failed} total`);
    console.log(`${"=".repeat(50)}`);

    if (failed > 0) {
      console.error("\n❌ SOME TESTS FAILED");
      process.exit(1);
    } else {
      console.log("\n🎉 ALL TESTS PASSED!");
    }

  } catch (err: any) {
    console.error("\n💥 TEST SUITE CRASHED:", err.message);
    console.error(err.stack);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log("🔌 Disconnected from test DB");

    // Auto-restore seed data since tests wiped Ecommerce-1
    console.log("\n🔄 Restoring seed data...");
    try {
      execSync("npx tsx seed-mens-clothing.ts", {
        cwd: process.cwd(),
        stdio: "pipe",
        timeout: 60000,
      });
      console.log("✅ Seed data restored\n");
    } catch (seedErr) {
      console.error("⚠️  Seed restore failed (non-fatal):", (seedErr as Error).message);
      console.log("   Run: npx tsx seed-mens-clothing.ts\n");
    }
  }
}

runTests();
