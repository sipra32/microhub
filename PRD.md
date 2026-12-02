# Product Requirements Document (PRD)
## Micro-Warehouse Discovery Platform (MicroHub)

**Version:** 1.0 (Phase 1 Implementation)  
**Target Domain:** Hyperlocal Delivery, Quick Commerce, and Last-Mile E-Commerce Logistics  

---

## 1. Executive Summary
Hyperlocal delivery platforms and e-commerce operators face rising last-mile delivery costs and fulfilment delays when dispatching from distant perimeter warehouses. Meanwhile, neighborhood retail shops (kirana stores, pharmacies, electronics outlets, hardware stores) frequently hold underutilized backroom, mezzanine, or cold-room capacity.

**MicroHub** is a full-stack web platform that connects local store owners with logistics and e-commerce businesses, enabling real-time geospatial discovery, transparent capacity management, structured booking workflows, and administrative verification across multiple cities.

---

## 2. Problem Statement & Objectives

### Core Challenges Addressed
- High capital expenditure and long-term lease lock-ins for dedicated urban dark stores.
- Delayed order fulfilment and high rider deadhead mileage from distant hubs.
- Lack of standardized visibility into verified neighborhood micro-storage spaces.
- Unused backroom storage capacity inside local retail outlets.

### Primary Objectives (Phase 1)
1. Enable local store owners to digitize, price, and list unused backroom/cold storage capacity.
2. Allow logistics and e-commerce teams to discover nearby micro-warehouses via map + radius search.
3. Enforce a structured booking lifecycle (`Requested → Approved / Rejected → Active → Completed`).
4. Provide role-based dashboards for Store Owners, Logistics Businesses, and Platform Admins.
5. Track platform KPIs including warehouse utilization, active booking rate, average booking duration, and estimated delivery time reduction.

---

## 3. Scope of Phase 1

### In Scope
- Web-based responsive SPA (desktop & mobile) backed by RESTful APIs and persistent SQLite storage.
- JWT authentication and Role-Based Access Control (`store_owner`, `business`, `admin`).
- Store Owner listing creation, capacity & availability toggling, coordinate pin-picking, and photo uploads.
- Interactive map discovery with Haversine radius filtering, city hubs, capacity/price/storage-type filters.
- Dynamic capacity reservation upon booking approval and automatic restoration upon completion/cancellation.
- Admin verification queue (store owners & listings), KPI analytics dashboard, and dispute resolution.

### Out of Scope (Phase 1)
- Physical IoT shelf sensors / automated barcode robotics.
- Direct third-party fleet dispatch routing.
- Automated payment gateway settlement (payment status tracking is supported).
- International customs / cross-border warehouses.

---

## 4. System Architecture & Tech Stack

- **Frontend:** React 18, React Router v6, Vite, Leaflet Interactive Maps (OpenStreetMap / CartoDB Voyager zero-key tiles + optional `VITE_MAPBOX_TOKEN`), Lucide Icons, modular CSS design system.
- **Backend:** Node.js (v22+), Express.js, JWT (`jsonwebtoken`), `bcryptjs`, `multer` (multi-photo upload), `helmet`, `cors`.
- **Database:** Relational SQLite via built-in `node:sqlite` (`DatabaseSync`) with foreign keys and WAL mode (`users`, `warehouses`, `bookings` tables).
- **Single-Origin Production Build:** Express serves both `/api/*` endpoints, `/uploads/*` media, and the built React `client/dist` bundle.

---

## 5. User Roles & Functional Requirements

### 5.1 Store Owner (`store_owner`)
- Register and authenticate with store & GST details.
- Create/edit micro-warehouse listings with interactive map pin placement, sq. ft & rack unit capacities, daily/weekly/monthly INR pricing, operating hours, amenities, and storage photos.
- Toggle real-time availability (`available`, `limited`, `unavailable`).
- Review incoming booking requests: Approve (automatically reserves capacity and invoices), Reject, Mark Active, or Mark Completed (restores capacity).

### 5.2 Business / Logistics Provider (`business`)
- Register and maintain company profile (company name, delivery vertical, GSTIN, primary city).
- Discover verified hubs using city presets, GPS, Haversine radius slider (2–50 km), storage type (`Ambient`, `Rack-Shelved`, `Climate-Controlled`, `Cold Storage`, `Secure Vault`), minimum sq. ft/units, and price caps.
- View detailed specifications, calculate proportional lease quotes, submit booking requests, track active storage leases, record payments, or raise disputes.

### 5.3 Platform Administrator (`admin`)
- Review and verify/reject pending store owners and micro-warehouse listings.
- Monitor platform-wide KPIs: Listed Micro-Warehouses, Active Booking Rate, Average Booking Duration, Warehouse Utilization Rate, City Coverage, and Estimated Last-Mile Delivery Time Reduction.
- Monitor all bookings and resolve raised disputes with resolution remarks.

---

## 6. Data Model Overview

- **`users`**: `id`, `name`, `email`, `password_hash`, `role`, `phone`, `company_name`, `gst_number`, `city`, `business_type`, `is_verified`, `verification_notes`, `created_at`
- **`warehouses`**: `id`, `owner_id`, `store_code`, `name`, `store_type`, `description`, `address`, `locality`, `city`, `state`, `pincode`, `latitude`, `longitude`, `total_sqft`, `available_sqft`, `total_units`, `available_units`, `storage_type`, `price_daily`, `price_weekly`, `price_monthly`, `access_hours`, `amenities`, `photos`, `availability_status`, `verification_status`, `avg_delivery_reduction_pct`
- **`bookings`**: `id`, `booking_code`, `warehouse_id`, `business_id`, `owner_id`, `pricing_plan`, `start_date`, `end_date`, `duration_days`, `requested_sqft`, `requested_units`, `goods_category`, `total_amount`, `status`, `payment_status`, `business_notes`, `owner_notes`, `dispute_status`, `dispute_reason`, `dispute_resolution`

---

## 7. Key Performance Indicators (KPIs)
| KPI | Definition |
| --- | --- |
| **Listed Micro-Warehouses** | Total micro-hubs registered, broken down by verified vs. pending |
| **Active Booking Rate** | `(Approved + Active Bookings) / Total Bookings × 100` |
| **Average Booking Duration** | Mean lease duration in days across all bookings |
| **Warehouse Utilization Rate** | `(Total Sq.Ft − Available Sq.Ft) / Total Sq.Ft × 100` |
| **Delivery Time Reduction %** | Average estimated last-mile transit reduction across verified hubs |

---

## 8. Future Enhancements (Phase 2+)
- Barcode/QR SKU-level inventory check-in and real-time stock ledger.
- Automated Razorpay/Stripe escrow payouts and GST invoicing.
- Two-way store ratings and SLA reliability scores.
- Dynamic surge pricing for festive/monsoon demand peaks.
