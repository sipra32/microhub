# MicroHub — Micro-Warehouse Discovery Platform

A full-stack hyperlocal micro-warehouse discovery and booking platform connecting logistics/e-commerce providers with small local retail stores (kiranas, pharmacies, electronics outlets, and depots) that have unused backroom, mezzanine, or cold storage capacity.

---

## Key Features

- **9 Interconnected Pages**:
  1. **Landing Page (`/`)**: Hyperlocal search bar, value proposition, and featured verified hubs.
  2. **Authentication (`/auth`)**: Role-based registration & login (`Store Owner`, `Logistics / Business`, `Admin`) plus one-click demo access.
  3. **Map & Radius Discovery (`/discover`)**: Interactive Leaflet map with Haversine radius circle filtering (2–50 km), city hubs, storage type, capacity (sq. ft & rack units), price cap, availability, and sorting.
  4. **Warehouse Specs & Quote Calculator (`/warehouses/:id`)**: Photo gallery, amenities, exact coordinates, proportional lease calculator, and booking request form.
  5. **Store Owner Dashboard (`/owner/dashboard`)**: Capacity utilization KPIs, quick availability toggling, and incoming booking request actions.
  6. **Create / Edit Listing (`/owner/listings/new`, `/owner/listings/:id/edit`)**: Interactive map coordinate picker, capacity & multi-tier pricing fields, and multi-photo upload.
  7. **Business / Logistics Dashboard (`/business/dashboard`)**: Active micro-hubs summary, leased sq. ft metrics, and company profile editor.
  8. **Booking Lifecycle Tracker (`/bookings`)**: Full stage tracking (`Requested → Approved / Rejected → Active → Completed / Cancelled`), payment status tracking, and dispute submission.
  9. **Admin Panel (`/admin`)**: Platform KPIs & analytics, city coverage, store owner & warehouse verification queues, and dispute resolution.

- **Dynamic Capacity Reservation**: Approving a booking automatically deducts `requested_sqft` and `requested_units` from the hub's availability; completing or cancelling an approved booking restores capacity automatically.

---

## Tech Stack

- **Frontend**: React 18, React Router v6, Vite, Leaflet (OpenStreetMap/CartoDB zero-key tiles + optional `VITE_MAPBOX_TOKEN`), Lucide Icons
- **Backend**: Node.js (`>=22.5`), Express.js, JWT, `bcryptjs`, `multer`, `helmet`, `cors`
- **Database**: SQLite via built-in `node:sqlite` (`DatabaseSync`) — persistent, zero external DB setup required

---

## Installation & Running Locally

### Prerequisites
- **Node.js v22.5.0 or higher** (tested on Node v26.14.0)
- **npm**

### 1. Install Dependencies
```bash
npm install
npm --prefix server install
npm --prefix client install
```

### 2. Configure Environment (Optional)
Copy `.env.example` to `.env` in the root folder if you want custom secrets or a Mapbox token:
```bash
cp .env.example .env
```
By default, the app uses CartoDB/OpenStreetMap tiles via Leaflet so the interactive map works immediately with **no API key required**. If you set `VITE_MAPBOX_TOKEN`, Leaflet automatically switches to Mapbox Streets tiles.

### 3. Seed Sample Data (Optional — auto-seeds on first start)
```bash
npm run seed
```

### 4. Run in Development Mode
Starts both Express backend (`http://localhost:5000`) and Vite frontend (`http://localhost:5173`):
```bash
npm run dev
```

### 5. Build & Run in Production Mode
Builds the React frontend into `client/dist` and serves both API + UI from Express on port `5000` (or `PORT` env var):
```bash
npm run build
npm start
```

---

## Test Credentials (Pre-Seeded Demo Accounts)

| Role | Name / Organization | Email | Password |
| --- | --- | --- | --- |
| **Admin** | Priya Deshmukh (MicroHub Ops) | `admin@microhub.in` | `Admin@123` |
| **Store Owner (Verified)** | Rajesh Sharma (Sharma Retail Hubs, BLR) | `owner@microhub.in` | `Owner@123` |
| **Store Owner (Verified)** | Meera Nair (CarePlus Pharma & Cold Depots) | `meera@microhub.in` | `Owner@123` |
| **Store Owner (Pending)** | Vikram Singh (Metro Hardware, Delhi NCR) | `vikram@microhub.in` | `Owner@123` |
| **Logistics Business** | Ananya Rao (SwiftBasket Quick Commerce) | `logistics@microhub.in` | `Biz@123` |
| **Logistics Business** | Karan Mehta (UrbanDrop Logistics) | `dispatch@microhub.in` | `Biz@123` |

---

## Running Automated Tests
```bash
npm test
```
Runs the backend integration test suite (`server/tests/api.test.js`) covering authentication, role-based access control, geospatial Haversine radius search, admin verification workflow, booking lifecycle transitions, capacity reservation/restoration, and dispute resolution.

---

## Deployment (Free Tier: Render Backend + Vercel Frontend)

### Option A: Split Deployment (Render for Backend + Vercel for Frontend)
1. **Push this repository to GitHub**.
2. **Deploy Backend on Render (Free Web Service)**:
   - Connect your GitHub repo on [Render](https://render.com) → **New Web Service**.
   - **Root Directory**: `server` (or keep root and use `npm --prefix server install` / `npm --prefix server start`)
   - **Build Command**: `npm install` (if Root Directory is `server`)
   - **Start Command**: `npm start`
   - **Environment Variables**:
     - `NODE_ENV` = `production`
     - `JWT_SECRET` = *(generate a strong random secret)*
     - `CORS_ORIGIN` = `https://your-vercel-app.vercel.app` *(update after Step 3, or set `*` during initial testing)*
   - Copy your live Render URL (e.g., `https://microhub-api.onrender.com`).
3. **Deploy Frontend on Vercel (Free Hobby Plan)**:
   - Import the same GitHub repo on [Vercel](https://vercel.com) → **New Project**.
   - **Framework Preset**: `Vite`
   - **Root Directory**: `client`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Environment Variables**:
     - `VITE_API_URL` = `https://microhub-api.onrender.com` *(your Render URL, no trailing slash)*
   - Click **Deploy**. Copy the live Vercel URL and set it in Render's `CORS_ORIGIN` variable.

### Option B: Single-Service Deployment on Render
A `render.yaml` and `.node-version` (`22.14.0`) are included at the repo root:
- **Build Command**: `npm install && npm --prefix server install && npm --prefix client install && npm run build`
- **Start Command**: `npm start`
- **Environment Variables**: `NODE_ENV=production`, `JWT_SECRET=<secure-random-string>`
