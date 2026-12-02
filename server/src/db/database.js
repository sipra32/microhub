import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from '../config/env.js';

let dbInstance = null;

export function getDb(customPath) {
  if (dbInstance && !customPath) {
    return dbInstance;
  }

  const targetPath = customPath || config.dbPath;
  if (targetPath !== ':memory:') {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  }

  const db = new DatabaseSync(targetPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (targetPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }
  initSchema(db);

  if (!customPath) {
    dbInstance = db;
  }
  return db;
}

export function setDbForTesting(db) {
  dbInstance = db;
}

export function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('store_owner', 'business', 'admin')),
      phone TEXT DEFAULT '',
      company_name TEXT DEFAULT '',
      gst_number TEXT DEFAULT '',
      city TEXT DEFAULT '',
      business_type TEXT DEFAULT '',
      is_verified INTEGER NOT NULL DEFAULT 0,
      verification_notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS warehouses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      store_code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      store_type TEXT NOT NULL,
      description TEXT NOT NULL,
      address TEXT NOT NULL,
      locality TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      pincode TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      total_sqft INTEGER NOT NULL,
      available_sqft INTEGER NOT NULL,
      total_units INTEGER NOT NULL,
      available_units INTEGER NOT NULL,
      storage_type TEXT NOT NULL CHECK(storage_type IN ('Ambient', 'Climate-Controlled', 'Cold Storage', 'Rack-Shelved', 'Secure Vault')),
      price_daily REAL NOT NULL,
      price_weekly REAL NOT NULL,
      price_monthly REAL NOT NULL,
      access_hours TEXT NOT NULL DEFAULT '07:00 AM - 10:00 PM',
      amenities TEXT NOT NULL DEFAULT '[]',
      photos TEXT NOT NULL DEFAULT '[]',
      availability_status TEXT NOT NULL DEFAULT 'available' CHECK(availability_status IN ('available', 'limited', 'unavailable')),
      verification_status TEXT NOT NULL DEFAULT 'pending' CHECK(verification_status IN ('pending', 'verified', 'rejected')),
      verification_notes TEXT DEFAULT '',
      avg_delivery_reduction_pct INTEGER NOT NULL DEFAULT 30,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_code TEXT NOT NULL UNIQUE,
      warehouse_id INTEGER NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
      business_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      pricing_plan TEXT NOT NULL CHECK(pricing_plan IN ('daily', 'weekly', 'monthly')),
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      duration_days INTEGER NOT NULL,
      requested_sqft INTEGER NOT NULL,
      requested_units INTEGER NOT NULL,
      goods_category TEXT NOT NULL DEFAULT 'General FMCG & Parcels',
      total_amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'Requested' CHECK(status IN ('Requested', 'Approved', 'Rejected', 'Active', 'Completed', 'Cancelled')),
      payment_status TEXT NOT NULL DEFAULT 'Pending' CHECK(payment_status IN ('Pending', 'Invoiced', 'Paid', 'Refunded')),
      business_notes TEXT DEFAULT '',
      owner_notes TEXT DEFAULT '',
      dispute_status TEXT NOT NULL DEFAULT 'None' CHECK(dispute_status IN ('None', 'Open', 'Resolved')),
      dispute_reason TEXT DEFAULT '',
      dispute_resolution TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_warehouses_city ON warehouses(city);
    CREATE INDEX IF NOT EXISTS idx_warehouses_owner ON warehouses(owner_id);
    CREATE INDEX IF NOT EXISTS idx_warehouses_verification ON warehouses(verification_status);
    CREATE INDEX IF NOT EXISTS idx_bookings_business ON bookings(business_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_owner ON bookings(owner_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_warehouse ON bookings(warehouse_id);
  `);
}
