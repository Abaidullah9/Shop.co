<div align="center">
  <h1>🛍️ Shop.co — Full-Stack E-Commerce Platform</h1>
  <p>A production-ready, highly scalable, and fully-typed MERN stack e-commerce application.</p>
  
  <a href="https://shop-co-rust-phi.vercel.app/" target="_blank">
    <img src="https://img.shields.io/badge/🔴_Live_Demo-shop--co.vercel.app-000000?style=for-the-badge&logo=vercel" alt="Live Demo" />
  </a>
</div>

<br />

## 📝 Overview

**Shop.co** is a modern, responsive full-stack e-commerce platform built from the ground up to showcase enterprise-level architectural patterns. It features an advanced **Role-Based Access Control (RBAC)** system, secure JWT authentication with refresh token rotation, and a comprehensive suite of endpoints to manage products, carts, orders, and payments.

The architecture is built with best practices in mind: strict TypeScript validation, native MongoDB aggregation pipelines for powerful analytics, atomic database transactions for safe checkout handling, and a modular service-oriented backend.

---

## ✨ Key Features

### 💻 Frontend (React + Vite)
- **Modern UI/UX:** Built with React, Vite, and highly customized CSS/Tailwind for a premium, responsive design across all devices.
- **Client-Side Routing:** Seamless SPA navigation using React Router.
- **State Management:** Efficient data fetching and global state handling.

### ⚙️ Backend (Node.js + Express)
- **Secure Authentication:** Cookie-based JWT authentication with access/refresh token rotation and bcrypt password hashing.
- **Advanced RBAC:** Granular API-level permissions managed through dynamic Roles and Actions.
- **Shopping Cart & Orders:**
  - 🛒 Unified Cart System supporting Guest UUIDs and Authenticated user cart merging.
  - 🏷️ Dynamic Coupon System with usage limits.
  - 💳 **Stripe Checkout Integration** with secure Webhook fulfillment.
  - 🔄 **Atomic MongoDB Transactions** for reliable stock decrementing and concurrency handling.
- **Admin Dashboard & Analytics:** Native MongoDB Aggregation pipelines powering endpoints for Total Revenue, Sales Charts, Top Selling Products, and Order Distributions.

### ☁️ Cloud Infrastructure
- **Image CDN:** Integrated with **Cloudinary** for scalable product image uploads and optimizations.
- **Deployment:** Frontend hosted on **Vercel** with the Backend API running on **Render**. Database managed via **MongoDB Atlas**.

---

## 🛠️ Tech Stack

**Frontend:**
![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB) ![Vite](https://img.shields.io/badge/vite-%23646CFF.svg?style=for-the-badge&logo=vite&logoColor=white) ![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white) 

**Backend:**
![NodeJS](https://img.shields.io/badge/node.js-6DA55F?style=for-the-badge&logo=node.js&logoColor=white) ![Express.js](https://img.shields.io/badge/express.js-%23404d59.svg?style=for-the-badge&logo=express&logoColor=%2361DAFB) ![MongoDB](https://img.shields.io/badge/MongoDB-%234ea94b.svg?style=for-the-badge&logo=mongodb&logoColor=white) ![JWT](https://img.shields.io/badge/JWT-black?style=for-the-badge&logo=JSON%20web%20tokens)

**Third-Party Services:**
![Stripe](https://img.shields.io/badge/Stripe-626CD9?style=for-the-badge&logo=Stripe&logoColor=white) ![Cloudinary](https://img.shields.io/badge/Cloudinary-3448C5?style=for-the-badge&logo=Cloudinary&logoColor=white) ![Vercel](https://img.shields.io/badge/Vercel-%23000000.svg?style=for-the-badge&logo=vercel&logoColor=white) ![Render](https://img.shields.io/badge/Render-%2346E3B7.svg?style=for-the-badge&logo=render&logoColor=white)

---

## 🚀 Running Locally

### Prerequisites
- Node.js (v18+)
- MongoDB Atlas Account
- Stripe Account (for Secret Key & Webhook Secret)
- Cloudinary Account (for Cloud Name, API Key, and API Secret)

### 1. Backend Setup
```bash
# Clone the repository
git clone https://github.com/Abaidullah9/Shop.co.git
cd Shop.co

# Install dependencies
npm install

# Create environment variables
cp .env.example .env
```
Populate your `.env` file:
```env
PORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/?appName=Shop.co
JWT_SECRET=your_super_secret_jwt_key
JWT_REFRESH_SECRET=your_super_secret_refresh_key
FRONTEND_URL=http://localhost:5173

# Stripe & Cloudinary Keys
STRIPE_SECRET_KEY=sk_test_...
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

**Seed the Database & Run:**
```bash
# Seed default roles, admin, and dummy products
npx tsx seed-mens-clothing.ts

# Start the development server
npm run dev
```

### 2. Frontend Setup
Open a new terminal window:
```bash
cd frontend
npm install

# Create environment variables
echo "VITE_API_URL=http://localhost:5000/api" > .env

# Start the frontend
npm run dev
```

## 🚀 Production Deployment (Render + Vercel)

The old Render service (`shop-co-d4py`) was **suspended by Render**, so the
live frontend loaded but every API call failed. To restore service:

1. **Render:** Unsuspend the old service, or delete it and create a new Web
   Service from the repo's `render.yaml` Blueprint
   (Dashboard → New → Blueprint). Set the `sync: false` env vars
   (`MONGO_URI`, Stripe/Cloudinary/SMTP as needed). `JWT_SECRET` /
   `JWT_REFRESH_SECRET` are auto-generated (must be ≥32 chars and different).
   Health check: `/health`.
2. **Vercel (frontend):** Set Root Directory to `frontend`, and set env var
   `VITE_API_URL=https://<your-render-service>.onrender.com/api`, then
   redeploy (the API URL is baked in at build time).
3. **Backend CORS:** Set `FRONTEND_URL=https://shop-co-rust-phi.vercel.app`
   (already the Blueprint default) so login cookies work cross-site.
4. **Seed (optional):** `ADMIN_PASSWORD=... CUSTOMER_PASSWORD=... npm run seed`
   — the seed wipes the database; it refuses production unless
   `SEED_CONFIRM=YES`.

Security notes: passwords require ≥8 characters (bcrypt cost 12), auth/csrf
origin guard + rate limits are always on outside tests, JWTs are HS256-pinned
15m access / 7d rotating refresh cookies (`httpOnly; Secure; SameSite=None`
in production), and Strict CSP/security headers are served by both the API
(helmet) and Vercel (`frontend/vercel.json`).

---
*Developed with best practices for real-world scaling and security by Abaidullah.*
