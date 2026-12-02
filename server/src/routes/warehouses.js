import express from 'express';
import { getDb } from '../db/database.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';
import { uploadWarehousePhotos } from '../middleware/upload.js';
import { CITY_HUBS, haversineDistanceKm, resolveCityCoordinates } from '../utils/geo.js';

const router = express.Router();

const STORAGE_TYPES = [
  'Ambient',
  'Climate-Controlled',
  'Cold Storage',
  'Rack-Shelved',
  'Secure Vault'
];

function formatWarehouse(row, userLat = null, userLng = null) {
  let amenities = [];
  let photos = [];
  try {
    amenities = JSON.parse(row.amenities || '[]');
  } catch {
    amenities = [];
  }
  try {
    photos = JSON.parse(row.photos || '[]');
  } catch {
    photos = [];
  }

  let distance_km = null;
  if (
    userLat !== null &&
    userLng !== null &&
    !Number.isNaN(userLat) &&
    !Number.isNaN(userLng)
  ) {
    distance_km = haversineDistanceKm(userLat, userLng, row.latitude, row.longitude);
  }

  const utilization_pct =
    row.total_sqft > 0
      ? Math.round(((row.total_sqft - row.available_sqft) / row.total_sqft) * 100)
      : 0;

  return {
    ...row,
    amenities,
    photos,
    distance_km,
    utilization_pct
  };
}

// Public search & discovery endpoint
router.get('/', optionalAuth, (req, res) => {
  try {
    const {
      city = '',
      search = '',
      lat,
      lng,
      radiusKm,
      minSqft,
      minUnits,
      minPrice,
      maxPrice,
      pricePlan = 'daily',
      storageType = '',
      availability = '',
      sort = 'nearest',
      includeUnverified = 'false'
    } = req.query;

    const db = getDb();
    const isAdmin = req.user?.role === 'admin';
    const showAllVerification = isAdmin && includeUnverified === 'true';

    let sql = `
      SELECT w.*, u.name AS owner_name, u.company_name AS owner_company,
             u.phone AS owner_phone, u.is_verified AS owner_verified
      FROM warehouses w
      JOIN users u ON w.owner_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (!showAllVerification) {
      sql += ` AND w.verification_status = 'verified'`;
    }

    if (city && city !== 'All Cities') {
      sql += ` AND LOWER(w.city) LIKE ?`;
      params.push(`%${String(city).trim().toLowerCase()}%`);
    }

    if (search) {
      const q = `%${String(search).trim().toLowerCase()}%`;
      sql += ` AND (
        LOWER(w.name) LIKE ? OR
        LOWER(w.locality) LIKE ? OR
        LOWER(w.address) LIKE ? OR
        LOWER(w.city) LIKE ? OR
        LOWER(w.store_type) LIKE ? OR
        LOWER(w.pincode) LIKE ? OR
        LOWER(w.description) LIKE ?
      )`;
      params.push(q, q, q, q, q, q, q);
    }

    if (storageType && storageType !== 'All') {
      sql += ` AND w.storage_type = ?`;
      params.push(storageType);
    }

    if (availability && availability !== 'All') {
      sql += ` AND w.availability_status = ?`;
      params.push(availability);
    }

    if (minSqft !== undefined && minSqft !== '' && !Number.isNaN(Number(minSqft))) {
      sql += ` AND w.available_sqft >= ?`;
      params.push(Number(minSqft));
    }

    if (minUnits !== undefined && minUnits !== '' && !Number.isNaN(Number(minUnits))) {
      sql += ` AND w.available_units >= ?`;
      params.push(Number(minUnits));
    }

    const priceCol =
      pricePlan === 'weekly'
        ? 'w.price_weekly'
        : pricePlan === 'monthly'
          ? 'w.price_monthly'
          : 'w.price_daily';

    if (minPrice !== undefined && minPrice !== '' && !Number.isNaN(Number(minPrice))) {
      sql += ` AND ${priceCol} >= ?`;
      params.push(Number(minPrice));
    }

    if (maxPrice !== undefined && maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
      sql += ` AND ${priceCol} <= ?`;
      params.push(Number(maxPrice));
    }

    const rows = db.prepare(sql).all(...params);

    // Resolve reference coordinates for radius search: explicit lat/lng or matched city hub
    let refLat = lat !== undefined && lat !== '' ? Number(lat) : null;
    let refLng = lng !== undefined && lng !== '' ? Number(lng) : null;

    if ((refLat === null || Number.isNaN(refLat)) && city && city !== 'All Cities') {
      const hub = resolveCityCoordinates(city);
      if (hub) {
        refLat = hub.lat;
        refLng = hub.lng;
      }
    }

    let formatted = rows.map((row) => formatWarehouse(row, refLat, refLng));

    const maxRadius =
      radiusKm !== undefined && radiusKm !== '' ? Number(radiusKm) : null;
    if (
      maxRadius !== null &&
      !Number.isNaN(maxRadius) &&
      refLat !== null &&
      refLng !== null &&
      !Number.isNaN(refLat) &&
      !Number.isNaN(refLng)
    ) {
      formatted = formatted.filter(
        (w) => w.distance_km !== null && w.distance_km <= maxRadius
      );
    }

    // Sorting
    formatted.sort((a, b) => {
      if (sort === 'nearest' && a.distance_km !== null && b.distance_km !== null) {
        return a.distance_km - b.distance_km;
      }
      if (sort === 'price_asc') {
        return a.price_daily - b.price_daily;
      }
      if (sort === 'price_desc') {
        return b.price_daily - a.price_daily;
      }
      if (sort === 'capacity_desc') {
        return b.available_sqft - a.available_sqft;
      }
      return b.id - a.id;
    });

    return res.json({
      warehouses: formatted,
      total: formatted.length,
      cityHubs: CITY_HUBS,
      referencePoint:
        refLat !== null && refLng !== null && !Number.isNaN(refLat) && !Number.isNaN(refLng)
          ? { lat: refLat, lng: refLng }
          : null
    });
  } catch (err) {
    console.error('Search warehouses error:', err);
    return res.status(500).json({ error: 'Failed to search micro-warehouses.' });
  }
});

// Store owner's own listings
router.get('/owner/mine', requireAuth, requireRole('store_owner', 'admin'), (req, res) => {
  try {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT w.*,
                (SELECT COUNT(*) FROM bookings b WHERE b.warehouse_id = w.id AND b.status IN ('Requested', 'Approved', 'Active')) AS active_bookings_count,
                (SELECT COALESCE(SUM(b.total_amount), 0) FROM bookings b WHERE b.warehouse_id = w.id AND b.status IN ('Approved', 'Active', 'Completed')) AS total_revenue
         FROM warehouses w
         WHERE w.owner_id = ?
         ORDER BY w.created_at DESC`
      )
      .all(req.user.id);

    return res.json({
      warehouses: rows.map((row) => formatWarehouse(row))
    });
  } catch (err) {
    console.error('Owner listings error:', err);
    return res.status(500).json({ error: 'Failed to fetch your store listings.' });
  }
});

// Photo upload endpoint for store owners
router.post(
  '/upload-photos',
  requireAuth,
  requireRole('store_owner', 'admin'),
  (req, res) => {
    uploadWarehousePhotos.array('photos', 5)(req, res, (err) => {
      if (err) {
        return res.status(400).json({ error: err.message || 'Image upload failed.' });
      }
      const urls = (req.files || []).map((file) => `/uploads/${file.filename}`);
      return res.status(201).json({ urls });
    });
  }
);

// Single micro-warehouse detail
router.get('/:id', optionalAuth, (req, res) => {
  try {
    const db = getDb();
    const row = db
      .prepare(
        `SELECT w.*, u.name AS owner_name, u.company_name AS owner_company,
                u.phone AS owner_phone, u.city AS owner_city, u.is_verified AS owner_verified
         FROM warehouses w
         JOIN users u ON w.owner_id = u.id
         WHERE w.id = ?`
      )
      .get(Number(req.params.id));

    if (!row) {
      return res.status(404).json({ error: 'Micro-warehouse not found.' });
    }

    const isOwnerOrAdmin =
      req.user && (req.user.role === 'admin' || req.user.id === row.owner_id);

    if (row.verification_status !== 'verified' && !isOwnerOrAdmin) {
      return res.status(404).json({ error: 'Micro-warehouse listing is not yet verified.' });
    }

    const completedBookings = db
      .prepare(
        `SELECT COUNT(*) AS count FROM bookings WHERE warehouse_id = ? AND status IN ('Active', 'Completed')`
      )
      .get(row.id);

    return res.json({
      warehouse: {
        ...formatWarehouse(row),
        completed_bookings_count: completedBookings?.count || 0
      }
    });
  } catch (err) {
    console.error('Get warehouse error:', err);
    return res.status(500).json({ error: 'Failed to load micro-warehouse details.' });
  }
});

// Create listing
router.post('/', requireAuth, requireRole('store_owner', 'admin'), (req, res) => {
  try {
    const {
      name,
      store_type,
      description,
      address,
      locality,
      city,
      state,
      pincode,
      latitude,
      longitude,
      total_sqft,
      available_sqft,
      total_units,
      available_units,
      storage_type,
      price_daily,
      price_weekly,
      price_monthly,
      access_hours = '07:00 AM - 10:00 PM',
      amenities = [],
      photos = [],
      availability_status = 'available',
      avg_delivery_reduction_pct = 30
    } = req.body || {};

    if (!name || !store_type || !description || !address || !locality || !city || !state || !pincode) {
      return res.status(400).json({ error: 'All store name and address fields are required.' });
    }

    const latNum = Number(latitude);
    const lngNum = Number(longitude);
    if (
      Number.isNaN(latNum) ||
      Number.isNaN(lngNum) ||
      latNum < -90 ||
      latNum > 90 ||
      lngNum < -180 ||
      lngNum > 180
    ) {
      return res.status(400).json({ error: 'Valid latitude and longitude coordinates are required.' });
    }

    const totalSqftNum = Number(total_sqft);
    const availSqftNum =
      available_sqft !== undefined && available_sqft !== ''
        ? Number(available_sqft)
        : totalSqftNum;
    const totalUnitsNum = Number(total_units);
    const availUnitsNum =
      available_units !== undefined && available_units !== ''
        ? Number(available_units)
        : totalUnitsNum;

    if (totalSqftNum < 20 || availSqftNum < 0 || availSqftNum > totalSqftNum) {
      return res.status(400).json({
        error: 'Total capacity must be at least 20 sq. ft and available sq. ft cannot exceed total sq. ft.'
      });
    }

    if (totalUnitsNum < 1 || availUnitsNum < 0 || availUnitsNum > totalUnitsNum) {
      return res.status(400).json({
        error: 'Total units must be at least 1 and available units cannot exceed total units.'
      });
    }

    if (!STORAGE_TYPES.includes(storage_type)) {
      return res.status(400).json({ error: 'Invalid storage type selected.' });
    }

    const dailyNum = Number(price_daily);
    const weeklyNum = Number(price_weekly);
    const monthlyNum = Number(price_monthly);
    if (dailyNum <= 0 || weeklyNum <= 0 || monthlyNum <= 0) {
      return res.status(400).json({ error: 'Daily, weekly, and monthly prices must be positive numbers.' });
    }

    const db = getDb();
    const cityPrefix = String(city).trim().slice(0, 3).toUpperCase() || 'HUB';
    const countRow = db.prepare('SELECT COUNT(*) AS c FROM warehouses').get();
    const storeCode = `MW-${cityPrefix}-${String((countRow?.c || 0) + 101)}`;

    const defaultPhoto = ['/sample-stores/urban-rack-bay.svg'];
    const cleanPhotos =
      Array.isArray(photos) && photos.length > 0 ? photos : defaultPhoto;
    const cleanAmenities = Array.isArray(amenities) ? amenities : [];

    // New listings enter 'pending' verification unless created directly by admin
    const verificationStatus = req.user.role === 'admin' ? 'verified' : 'pending';

    const result = db
      .prepare(
        `INSERT INTO warehouses (
          owner_id, store_code, name, store_type, description,
          address, locality, city, state, pincode, latitude, longitude,
          total_sqft, available_sqft, total_units, available_units,
          storage_type, price_daily, price_weekly, price_monthly,
          access_hours, amenities, photos, availability_status, verification_status,
          avg_delivery_reduction_pct
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        req.user.id,
        storeCode,
        String(name).trim(),
        String(store_type).trim(),
        String(description).trim(),
        String(address).trim(),
        String(locality).trim(),
        String(city).trim(),
        String(state).trim(),
        String(pincode).trim(),
        latNum,
        lngNum,
        totalSqftNum,
        availSqftNum,
        totalUnitsNum,
        availUnitsNum,
        storage_type,
        dailyNum,
        weeklyNum,
        monthlyNum,
        String(access_hours).trim(),
        JSON.stringify(cleanAmenities),
        JSON.stringify(cleanPhotos),
        availability_status,
        verificationStatus,
        Number(avg_delivery_reduction_pct) || 30
      );

    const created = db
      .prepare('SELECT * FROM warehouses WHERE id = ?')
      .get(result.lastInsertRowid);

    return res.status(201).json({
      message:
        verificationStatus === 'pending'
          ? 'Micro-warehouse listed and submitted for admin verification.'
          : 'Micro-warehouse listed and verified.',
      warehouse: formatWarehouse(created)
    });
  } catch (err) {
    console.error('Create warehouse error:', err);
    return res.status(500).json({ error: 'Failed to create micro-warehouse listing.' });
  }
});

// Update listing
router.put('/:id', requireAuth, requireRole('store_owner', 'admin'), (req, res) => {
  try {
    const db = getDb();
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM warehouses WHERE id = ?').get(id);

    if (!existing) {
      return res.status(404).json({ error: 'Micro-warehouse not found.' });
    }

    if (req.user.role !== 'admin' && existing.owner_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only edit your own store listings.' });
    }

    const body = req.body || {};
    const totalSqft = body.total_sqft !== undefined ? Number(body.total_sqft) : existing.total_sqft;
    const availableSqft =
      body.available_sqft !== undefined ? Number(body.available_sqft) : existing.available_sqft;
    const totalUnits = body.total_units !== undefined ? Number(body.total_units) : existing.total_units;
    const availableUnits =
      body.available_units !== undefined ? Number(body.available_units) : existing.available_units;

    if (availableSqft < 0 || availableSqft > totalSqft || availableUnits < 0 || availableUnits > totalUnits) {
      return res.status(400).json({ error: 'Available capacity cannot be negative or exceed total capacity.' });
    }

    const amenitiesJson = Array.isArray(body.amenities)
      ? JSON.stringify(body.amenities)
      : existing.amenities;
    const photosJson =
      Array.isArray(body.photos) && body.photos.length > 0
        ? JSON.stringify(body.photos)
        : existing.photos;

    db.prepare(
      `UPDATE warehouses SET
        name = ?, store_type = ?, description = ?, address = ?, locality = ?,
        city = ?, state = ?, pincode = ?, latitude = ?, longitude = ?,
        total_sqft = ?, available_sqft = ?, total_units = ?, available_units = ?,
        storage_type = ?, price_daily = ?, price_weekly = ?, price_monthly = ?,
        access_hours = ?, amenities = ?, photos = ?, availability_status = ?,
        updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      body.name ?? existing.name,
      body.store_type ?? existing.store_type,
      body.description ?? existing.description,
      body.address ?? existing.address,
      body.locality ?? existing.locality,
      body.city ?? existing.city,
      body.state ?? existing.state,
      body.pincode ?? existing.pincode,
      body.latitude !== undefined ? Number(body.latitude) : existing.latitude,
      body.longitude !== undefined ? Number(body.longitude) : existing.longitude,
      totalSqft,
      availableSqft,
      totalUnits,
      availableUnits,
      body.storage_type ?? existing.storage_type,
      body.price_daily !== undefined ? Number(body.price_daily) : existing.price_daily,
      body.price_weekly !== undefined ? Number(body.price_weekly) : existing.price_weekly,
      body.price_monthly !== undefined ? Number(body.price_monthly) : existing.price_monthly,
      body.access_hours ?? existing.access_hours,
      amenitiesJson,
      photosJson,
      body.availability_status ?? existing.availability_status,
      id
    );

    const updated = db.prepare('SELECT * FROM warehouses WHERE id = ?').get(id);
    return res.json({
      message: 'Micro-warehouse updated successfully.',
      warehouse: formatWarehouse(updated)
    });
  } catch (err) {
    console.error('Update warehouse error:', err);
    return res.status(500).json({ error: 'Failed to update micro-warehouse.' });
  }
});

// Quick availability status toggle
router.patch('/:id/availability', requireAuth, requireRole('store_owner', 'admin'), (req, res) => {
  try {
    const { availability_status } = req.body || {};
    if (!['available', 'limited', 'unavailable'].includes(availability_status)) {
      return res.status(400).json({ error: 'Invalid availability status.' });
    }

    const db = getDb();
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM warehouses WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Micro-warehouse not found.' });
    }
    if (req.user.role !== 'admin' && existing.owner_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to update this listing.' });
    }

    db.prepare(
      `UPDATE warehouses SET availability_status = ?, updated_at = datetime('now') WHERE id = ?`
    ).run(availability_status, id);

    const updated = db.prepare('SELECT * FROM warehouses WHERE id = ?').get(id);
    return res.json({
      message: `Availability updated to ${availability_status}.`,
      warehouse: formatWarehouse(updated)
    });
  } catch (err) {
    console.error('Availability patch error:', err);
    return res.status(500).json({ error: 'Failed to update availability.' });
  }
});

router.delete('/:id', requireAuth, requireRole('store_owner', 'admin'), (req, res) => {
  try {
    const db = getDb();
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM warehouses WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Micro-warehouse not found.' });
    }
    if (req.user.role !== 'admin' && existing.owner_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to delete this listing.' });
    }

    const activeBooking = db
      .prepare(
        `SELECT id FROM bookings WHERE warehouse_id = ? AND status IN ('Approved', 'Active')`
      )
      .get(id);
    if (activeBooking) {
      return res.status(409).json({
        error: 'Cannot delete a micro-warehouse with approved or active storage bookings.'
      });
    }

    db.prepare('DELETE FROM warehouses WHERE id = ?').run(id);
    return res.json({ message: 'Micro-warehouse listing deleted.' });
  } catch (err) {
    console.error('Delete warehouse error:', err);
    return res.status(500).json({ error: 'Failed to delete micro-warehouse.' });
  }
});

export default router;
