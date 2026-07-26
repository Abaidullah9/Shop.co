"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const user_routes_1 = __importDefault(require("./user.routes"));
const size_routes_1 = __importDefault(require("./size.routes"));
const shippingAddress_routes_1 = __importDefault(require("./shippingAddress.routes"));
const sale_routes_1 = __importDefault(require("./sale.routes"));
const role_routes_1 = __importDefault(require("./role.routes"));
const review_routes_1 = __importDefault(require("./review.routes"));
const productVariant_routes_1 = __importDefault(require("./productVariant.routes"));
const product_routes_1 = __importDefault(require("./product.routes"));
const payment_routes_1 = __importDefault(require("./payment.routes"));
const order_routes_1 = __importDefault(require("./order.routes"));
const coupon_routes_1 = __importDefault(require("./coupon.routes"));
const color_routes_1 = __importDefault(require("./color.routes"));
const category_routes_1 = __importDefault(require("./category.routes"));
const cart_routes_1 = __importDefault(require("./cart.routes"));
const brand_routes_1 = __importDefault(require("./brand.routes"));
const action_routes_1 = __importDefault(require("./action.routes"));
const analytics_routes_1 = __importDefault(require("./analytics.routes"));
const express_1 = require("express");
const rateLimiter_1 = require("../middlewares/rateLimiter");
const router = (0, express_1.Router)();
if (process.env.NODE_ENV === "production") {
    router.use(rateLimiter_1.generalApiLimiter);
}
router.use("/analytics", analytics_routes_1.default);
router.use("/actions", action_routes_1.default);
router.use("/brands", brand_routes_1.default);
router.use("/carts", cart_routes_1.default);
router.use("/categories", category_routes_1.default);
router.use("/colors", color_routes_1.default);
router.use("/coupons", coupon_routes_1.default);
router.use("/orders", order_routes_1.default);
router.use("/payments", payment_routes_1.default);
router.use("/products", product_routes_1.default);
router.use("/productVariants", productVariant_routes_1.default);
router.use("/reviews", review_routes_1.default);
router.use("/roles", role_routes_1.default);
router.use("/sales", sale_routes_1.default);
router.use("/shipping-addresses", shippingAddress_routes_1.default);
router.use("/sizes", size_routes_1.default);
router.use("/users", user_routes_1.default);
exports.default = router;
//# sourceMappingURL=index.js.map