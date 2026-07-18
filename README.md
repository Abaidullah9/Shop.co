# Full-Stack E-Commerce Backend API 🛒🚀

A production-ready, highly scalable, and fully-typed Node.js/Express REST API backend designed for modern e-commerce platforms. 

## 📝 Description

This repository serves as a robust backend infrastructure for an e-commerce platform. It features an advanced **Role-Based Access Control (RBAC)** system, secure JWT authentication with refresh token rotation, and a comprehensive suite of endpoints to manage products, categories, variants, carts, orders, and payments.

The architecture is built with enterprise standards in mind: utilizing strict TypeScript validation, Data Transfer Objects (DTOs), centralized error handling, native MongoDB aggregation pipelines for powerful analytics, and atomic database transactions for safe checkout handling.

## ✨ Key Features

- **Secure Authentication:** Cookie-based JWT authentication with access/refresh token rotation, bcrypt password hashing, and secure password reset flows.
- **Advanced RBAC:** Granular API-level permissions managed through dynamic Roles and Actions.
- **Comprehensive Product Catalog:**
  - 📦 Categories, Brands, Colors, and Sizes management
  - 👕 Products & Product Variants (SKU tracking, dynamic pricing, and stock management)
  - ⭐ Product Reviews & Ratings (with automatic aggregate calculation)
- **Shopping Cart & Orders:**
  - 🛒 Unified Cart System (Guest UUID and Authenticated user cart merging)
  - 🏷️ Coupon System with usage limits and dynamic discount calculation
  - 💳 Stripe Checkout Integration with secure Webhook fulfillment
  - 🔄 Atomic MongoDB Transactions for reliable stock decrementing and idempotency handling
- **Admin Dashboard & Analytics:** Native MongoDB Aggregation pipelines powering endpoints for Total Revenue, Sales Charts, Top Selling Products, and Order Distributions.
- **Cloud Infrastructure:** Integrated with **Cloudinary** for scalable image uploads and **Stripe** for payment processing.
- **Scalable Architecture:** Clean separation of concerns between Routes, Controllers, and Services.
- **Background Jobs:** Built-in node-cron jobs for abandoned checkout recovery.

## 🛠️ Tech Stack

- **Runtime:** Node.js
- **Language:** TypeScript
- **Framework:** Express.js
- **Database:** MongoDB & Mongoose
- **Authentication:** JSON Web Tokens (JWT)
- **Payment Processing:** Stripe
- **File Handling & CDN:** Multer & Cloudinary
- **Rate Limiting:** express-rate-limit

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- MongoDB (Running as a **Replica Set** for transaction support)
- Stripe Account (for Secret Key & Webhook Secret)
- Cloudinary Account (for Cloud Name, API Key, and API Secret)

### Installation

1. Clone the repository: `git clone https://github.com/Abaidullah9/Ecommerce-Backend.git`
2. Run `npm install`
3. Create a `.env` file in the root directory:
   ```env
   PORT=3000
   MONGO_URI=mongodb://localhost:27017/Ecommerce-1
   JWT_SECRET=your_super_secret_jwt_key
   JWT_REFRESH_SECRET=your_super_secret_refresh_key
   
   # Stripe
   STRIPE_SECRET_KEY=sk_test_your_key_here
   
   # Cloudinary
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret
   ```
4. Run `npm run build` to compile the TypeScript code.
5. Initialize Database (Seed Admin User, Roles, and Dummy Products): `npx tsx src/seed.ts`
6. Start the server: `npm run dev` (development) or `npm start` (production).

## 📖 API Documentation Structure

By default, the server runs on `http://localhost:3000/api`.

### Authentication & Users
- `POST /users` - Register a new user
- `POST /users/login` - Authenticate user and receive JWT cookies
- `POST /users/refresh` - Rotate access tokens
- `POST /users/forgotPassword` - Request password reset link

### Catalog Management (Admin Protected)
- `CRUD /categories`
- `CRUD /brands`
- `CRUD /products`
- `CRUD /productVariants`

### Shopping Flow
- `POST /carts` - Add to cart (Generates Guest UUID if not authenticated)
- `GET /carts` - Fetch current cart
- `POST /carts/apply-coupon` - Apply a discount coupon
- `POST /orders` - Checkout and create an order (Triggers MongoDB Transaction)
- `POST /payments/create-checkout-session` - Generate a Stripe Checkout URL
- `POST /payments/webhook` - Stripe fulfillment webhook

### Admin Analytics
- `GET /analytics/overview` - High-level KPIs (Revenue, Orders, Customers)
- `GET /analytics/sales-chart` - Time-series revenue chart data
- `GET /analytics/top-products` - Best performing SKUs

---
*Developed with best practices for real-world scaling and security.*
