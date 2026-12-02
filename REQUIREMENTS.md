# Micro-Warehouse Discovery Platform — Project Requirements & Technical Specification

## Context
Hyperlocal delivery and e-commerce businesses require fast and efficient inventory storage close to customers. Setting up dedicated warehouses in every area is expensive and operationally complex, while many small retail stores and local shops have unused storage capacity that can act as micro-warehouses to enable faster deliveries and reduce last-mile costs.

## Problem Statement
- High warehouse setup and rental costs
- Delayed deliveries due to distant storage locations
- Poor inventory distribution across cities
- Underutilized storage capacity in local stores
- Lack of visibility into available micro-storage spaces

## Primary Objectives
- Connect small local stores with logistics providers
- Enable discovery of nearby micro-warehouses
- Optimize inventory distribution for hyperlocal delivery
- Reduce last-mile delivery time and cost
- Improve storage utilization efficiency

## Secondary Objectives
- Create additional revenue streams for local stores
- Support faster same-day and next-day delivery
- Digitize local storage capacity management
- Provide real-time availability tracking

## Scope (Phase 1)
### In Scope
- Web-based discovery platform
- Store owner registration & listing
- Storage capacity management
- Location-based search
- Booking/request management
- Admin dashboard
- Basic analytics

### Out of Scope
- Physical inventory tracking via IoT
- Automated robotics storage
- International warehouse integration
- Direct logistics fleet management

## Functional Requirements
### Store Owner Module
- Register and verify account
- Add micro-warehouse listing
- Define storage capacity (sq. ft / units)
- Set pricing (daily/weekly/monthly)
- Upload photos of storage space
- Update availability status
- View booking requests and accept or reject requests

### Business / Logistics Module
- Register and create company profile
- Search micro-warehouses by location
- Filter by capacity, price, and availability
- View warehouse details
- Send booking request
- Track active storage bookings and view booking history

### Discovery & Search Module
- Location-based search with interactive map integration
- Radius-based filtering
- Price, capacity, storage type, and availability filters

### Booking & Management Module
- Send storage request
- Owner approval workflow (`Requested → Approved / Rejected → Active → Completed`)
- Booking confirmation and duration management
- Basic payment status tracking (`Pending → Invoiced → Paid`)

### Admin Module
- Verify store owners and listings
- Monitor bookings
- Handle disputes
- View analytics (listed micro-warehouses, active booking rate, average booking duration, warehouse utilization rate, delivery time reduction %)

## Non-Functional Requirements
- Fast page loading (<3 seconds)
- Secure JWT authentication and role-based access control
- Scalable multi-city architecture
- Responsive design (mobile & desktop)
- Reliable search performance

## Deliverables Checklist
- Complete interconnected web application (9 pages)
- Store Owner, Business/Logistics User, and Admin dashboards
- Location-based search with interactive map integration
- Booking request and approval workflow with capacity sync
- Project Requirements Document (`PRD.md`)
- `README.md` with installation steps, test credentials, and Render/Vercel deployment instructions
