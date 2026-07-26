# Run Doc — E-Commerce Full Stack

## Prerequisites
- MongoDB running on localhost:27017 (or configure via MONGO_URI in env)
- Node.js 18+
- npm packages installed at root (`npm install`) and frontend (`cd frontend && npm install`)

## Backend (Express, port 5000)
```
cd D:/Internship/Ecommerce-1 && npx tsx src/server.ts
```
Starts the API server on http://localhost:5000

## Frontend (Vite, port 5173)
```
cd D:/Internship/Ecommerce-1/frontend && npx vite --port 5173
```
Starts the Vite dev server on http://localhost:5173

## Seed data (if starting fresh)
```
cd D:/Internship/Ecommerce-1 && npx tsx seed.ts
```

## Environment
- Backend uses `.env` at project root (MongoDB, Stripe keys, etc.)
- Dashboard URL: http://localhost:5173/admin (login with admin credentials)
- Store URL: http://localhost:5173/shop
