import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { initSchema, setDbForTesting } from '../src/db/database.js';
import { seedDatabase } from '../src/db/seed.js';
import { createApp } from '../src/app.js';

let server;
let baseUrl;
let db;

async function request(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

before(async () => {
  db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  initSchema(db);
  setDbForTesting(db);
  seedDatabase({ force: true, db });

  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (db) {
    db.close();
  }
});

describe('Micro-Warehouse Discovery Platform API', () => {
  it('returns healthy status on GET /api/health', async () => {
    const res = await request('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.status, 'ok');
  });

  it('prevents self-registration as admin and supports business registration + login', async () => {
    const blocked = await request('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Rogue Admin',
        email: 'rogue@microhub.in',
        password: 'Password123',
        role: 'admin'
      }
    });
    assert.equal(blocked.status, 400);

    const reg = await request('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Test Logistics Lead',
        email: 'testbiz@microhub.in',
        password: 'Password123',
        role: 'business',
        company_name: 'FastMile Express',
        city: 'Bengaluru'
      }
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.data.token);
    assert.equal(reg.data.user.role, 'business');

    const me = await request('/api/auth/me', { token: reg.data.token });
    assert.equal(me.status, 200);
    assert.equal(me.data.user.email, 'testbiz@microhub.in');
  });

  it('filters verified warehouses by city, Haversine radius, capacity, and storage type', async () => {
    const allRes = await request('/api/warehouses?city=Bengaluru&radiusKm=20');
    assert.equal(allRes.status, 200);
    assert.equal(allRes.data.warehouses.length, 4);
    allRes.data.warehouses.forEach((w) => {
      assert.equal(w.verification_status, 'verified');
      assert.ok(w.distance_km <= 20);
    });

    const coldRes = await request('/api/warehouses?city=Bengaluru&storageType=Cold%20Storage');
    assert.equal(coldRes.status, 200);
    assert.equal(coldRes.data.warehouses.length, 1);
    assert.equal(coldRes.data.warehouses[0].locality, 'HSR Layout');
  });

  it('enforces store owner listing -> admin verification -> public discovery visibility', async () => {
    const ownerLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'owner@microhub.in', password: 'Owner@123' }
    });
    assert.equal(ownerLogin.status, 200);
    const ownerToken = ownerLogin.data.token;

    const createRes = await request('/api/warehouses', {
      method: 'POST',
      token: ownerToken,
      body: {
        name: 'Jayanagar 4th Block Cold & Dry Hub',
        store_type: 'Supermarket Backroom',
        description: 'Clean backroom shelving near Jayanagar Metro.',
        address: '14, 11th Main, 4th Block',
        locality: 'Jayanagar',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560011',
        latitude: 12.9299,
        longitude: 77.5838,
        total_sqft: 500,
        available_sqft: 500,
        total_units: 20,
        available_units: 20,
        storage_type: 'Rack-Shelved',
        price_daily: 700,
        price_weekly: 4500,
        price_monthly: 17000
      }
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.data.warehouse.verification_status, 'pending');
    const newWarehouseId = createRes.data.warehouse.id;

    // Pending listing must NOT show in public search
    const beforeVerify = await request('/api/warehouses?search=Jayanagar');
    assert.equal(beforeVerify.data.warehouses.length, 0);

    // Admin verifies listing
    const adminLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@microhub.in', password: 'Admin@123' }
    });
    const adminToken = adminLogin.data.token;

    const verifyRes = await request(`/api/admin/warehouses/${newWarehouseId}/verify`, {
      method: 'PATCH',
      token: adminToken,
      body: { verification_status: 'verified', verification_notes: 'Inspection passed' }
    });
    assert.equal(verifyRes.status, 200);

    const afterVerify = await request('/api/warehouses?search=Jayanagar');
    assert.equal(afterVerify.data.warehouses.length, 1);
    assert.equal(afterVerify.data.warehouses[0].id, newWarehouseId);
  });

  it('executes full booking lifecycle (Requested -> Approved -> Active -> Completed) with capacity sync', async () => {
    const bizLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'logistics@microhub.in', password: 'Biz@123' }
    });
    const bizToken = bizLogin.data.token;

    const ownerLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'owner@microhub.in', password: 'Owner@123' }
    });
    const ownerToken = ownerLogin.data.token;

    // Target Indiranagar hub (id 2, 620 available_sqft, 30 available_units)
    const beforeWh = await request('/api/warehouses/2');
    const startSqft = beforeWh.data.warehouse.available_sqft;
    const startUnits = beforeWh.data.warehouse.available_units;

    const bookingRes = await request('/api/bookings', {
      method: 'POST',
      token: bizToken,
      body: {
        warehouse_id: 2,
        pricing_plan: 'weekly',
        start_date: '2026-12-10',
        end_date: '2026-12-16',
        requested_sqft: 200,
        requested_units: 10,
        goods_category: 'FMCG & Personal Care'
      }
    });
    assert.equal(bookingRes.status, 201);
    assert.equal(bookingRes.data.booking.status, 'Requested');
    const bookingId = bookingRes.data.booking.id;

    // Business cannot self-approve
    const forbiddenApprove = await request(`/api/bookings/${bookingId}/status`, {
      method: 'PATCH',
      token: bizToken,
      body: { status: 'Approved' }
    });
    assert.equal(forbiddenApprove.status, 403);

    // Owner approves -> capacity deducted, payment becomes Invoiced
    const approveRes = await request(`/api/bookings/${bookingId}/status`, {
      method: 'PATCH',
      token: ownerToken,
      body: { status: 'Approved', owner_notes: 'Mezzanine bay M1 assigned' }
    });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.data.booking.status, 'Approved');
    assert.equal(approveRes.data.booking.payment_status, 'Invoiced');

    const duringWh = await request('/api/warehouses/2');
    assert.equal(duringWh.data.warehouse.available_sqft, startSqft - 200);
    assert.equal(duringWh.data.warehouse.available_units, startUnits - 10);

    // Move Approved -> Active -> Completed -> capacity restored
    const activeRes = await request(`/api/bookings/${bookingId}/status`, {
      method: 'PATCH',
      token: ownerToken,
      body: { status: 'Active' }
    });
    assert.equal(activeRes.status, 200);
    assert.equal(activeRes.data.booking.status, 'Active');

    const completeRes = await request(`/api/bookings/${bookingId}/status`, {
      method: 'PATCH',
      token: ownerToken,
      body: { status: 'Completed' }
    });
    assert.equal(completeRes.status, 200);
    assert.equal(completeRes.data.booking.status, 'Completed');

    const afterWh = await request('/api/warehouses/2');
    assert.equal(afterWh.data.warehouse.available_sqft, startSqft);
    assert.equal(afterWh.data.warehouse.available_units, startUnits);
  });

  it('supports admin analytics KPIs and dispute resolution', async () => {
    const adminLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@microhub.in', password: 'Admin@123' }
    });
    const adminToken = adminLogin.data.token;

    const analyticsRes = await request('/api/admin/analytics', { token: adminToken });
    assert.equal(analyticsRes.status, 200);
    assert.ok(analyticsRes.data.kpis.listedMicroWarehouses >= 10);
    assert.ok(analyticsRes.data.kpis.warehouseUtilizationRate >= 0);

    // Seeded booking 7 has an Open dispute
    const resolveRes = await request('/api/admin/disputes/7/resolve', {
      method: 'PATCH',
      token: adminToken,
      body: { dispute_resolution: 'Issued ₹300 SLA credit to UrbanDrop account.' }
    });
    assert.equal(resolveRes.status, 200);
    assert.equal(resolveRes.data.booking.dispute_status, 'Resolved');
  });
});
