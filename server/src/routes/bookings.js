import express from 'express';
import { getDb } from '../db/database.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { calculateBookingQuote } from '../utils/pricing.js';

const router = express.Router();

function syncWarehouseAvailability(db, warehouseId) {
  const wh = db.prepare('SELECT * FROM warehouses WHERE id = ?').get(warehouseId);
  if (!wh) return;

  let nextStatus = wh.availability_status;
  if (wh.available_sqft <= 0 || wh.available_units <= 0) {
    nextStatus = 'unavailable';
  } else if (wh.available_sqft <= wh.total_sqft * 0.25) {
    nextStatus = 'limited';
  } else if (wh.availability_status === 'unavailable' || wh.availability_status === 'limited') {
    nextStatus = 'available';
  }

  db.prepare(`UPDATE warehouses SET availability_status = ?, updated_at = datetime('now') WHERE id = ?`).run(
    nextStatus,
    warehouseId
  );
}

// Instant price quote preview
router.post('/quote', (req, res) => {
  try {
    const { warehouse_id, pricing_plan, start_date, end_date, requested_sqft } = req.body || {};
    const db = getDb();
    const warehouse = db.prepare('SELECT * FROM warehouses WHERE id = ?').get(Number(warehouse_id));
    if (!warehouse) {
      return res.status(404).json({ error: 'Micro-warehouse not found.' });
    }

    const quote = calculateBookingQuote({
      startDate: start_date,
      endDate: end_date,
      pricingPlan: pricing_plan,
      priceDaily: warehouse.price_daily,
      priceWeekly: warehouse.price_weekly,
      priceMonthly: warehouse.price_monthly,
      requestedSqft: Number(requested_sqft) || warehouse.available_sqft,
      totalSqft: warehouse.total_sqft
    });

    return res.json({ quote });
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Unable to compute quote.' });
  }
});

// Create a new booking request (Business / Logistics user)
router.post('/', requireAuth, requireRole('business', 'admin'), (req, res) => {
  try {
    const {
      warehouse_id,
      pricing_plan = 'weekly',
      start_date,
      end_date,
      requested_sqft,
      requested_units = 1,
      goods_category = 'Hyperlocal FMCG & Parcels',
      business_notes = ''
    } = req.body || {};

    if (!warehouse_id || !start_date || !end_date || !requested_sqft) {
      return res.status(400).json({
        error: 'Warehouse, start date, end date, and requested capacity (sq. ft) are required.'
      });
    }

    const db = getDb();
    const warehouse = db.prepare('SELECT * FROM warehouses WHERE id = ?').get(Number(warehouse_id));

    if (!warehouse) {
      return res.status(404).json({ error: 'Micro-warehouse not found.' });
    }

    if (warehouse.verification_status !== 'verified') {
      return res.status(400).json({
        error: 'This micro-warehouse is pending admin verification and cannot accept bookings yet.'
      });
    }

    if (warehouse.availability_status === 'unavailable' || warehouse.available_sqft <= 0) {
      return res.status(400).json({
        error: 'This micro-warehouse currently has no available storage capacity.'
      });
    }

    const reqSqft = Number(requested_sqft);
    const reqUnits = Number(requested_units);
    if (reqSqft <= 0 || reqSqft > warehouse.available_sqft) {
      return res.status(400).json({
        error: `Requested sq. ft must be between 1 and ${warehouse.available_sqft} sq. ft.`
      });
    }

    if (reqUnits <= 0 || reqUnits > warehouse.available_units) {
      return res.status(400).json({
        error: `Requested units must be between 1 and ${warehouse.available_units} units.`
      });
    }

    let quote;
    try {
      quote = calculateBookingQuote({
        startDate: start_date,
        endDate: end_date,
        pricingPlan: pricing_plan,
        priceDaily: warehouse.price_daily,
        priceWeekly: warehouse.price_weekly,
        priceMonthly: warehouse.price_monthly,
        requestedSqft: reqSqft,
        totalSqft: warehouse.total_sqft
      });
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }

    const countRow = db.prepare('SELECT COUNT(*) AS c FROM bookings').get();
    const bookingCode = `BK-2026-${String((countRow?.c || 0) + 1001)}`;

    const result = db
      .prepare(
        `INSERT INTO bookings (
          booking_code, warehouse_id, business_id, owner_id,
          pricing_plan, start_date, end_date, duration_days,
          requested_sqft, requested_units, goods_category,
          total_amount, status, payment_status, business_notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Requested', 'Pending', ?)`
      )
      .run(
        bookingCode,
        warehouse.id,
        req.user.id,
        warehouse.owner_id,
        pricing_plan,
        start_date,
        end_date,
        quote.durationDays,
        reqSqft,
        reqUnits,
        String(goods_category).trim(),
        quote.totalAmount,
        String(business_notes).trim()
      );

    const created = db
      .prepare(
        `SELECT b.*, w.name AS warehouse_name, w.locality AS warehouse_locality, w.city AS warehouse_city,
                w.store_code, w.storage_type
         FROM bookings b
         JOIN warehouses w ON b.warehouse_id = w.id
         WHERE b.id = ?`
      )
      .get(result.lastInsertRowid);

    return res.status(201).json({
      message: 'Booking request submitted to the store owner.',
      booking: created
    });
  } catch (err) {
    console.error('Create booking error:', err);
    return res.status(500).json({ error: 'Failed to create booking request.' });
  }
});

// List bookings scoped by user role
router.get('/', requireAuth, (req, res) => {
  try {
    const { status = '', dispute_status = '' } = req.query;
    const db = getDb();

    let sql = `
      SELECT b.*,
             w.name AS warehouse_name, w.store_code, w.locality AS warehouse_locality,
             w.city AS warehouse_city, w.address AS warehouse_address, w.storage_type,
             w.photos AS warehouse_photos,
             bu.name AS business_contact, bu.company_name AS business_company,
             bu.email AS business_email, bu.phone AS business_phone,
             ou.name AS owner_name, ou.company_name AS owner_company,
             ou.email AS owner_email, ou.phone AS owner_phone
      FROM bookings b
      JOIN warehouses w ON b.warehouse_id = w.id
      JOIN users bu ON b.business_id = bu.id
      JOIN users ou ON b.owner_id = ou.id
      WHERE 1=1
    `;
    const params = [];

    if (req.user.role === 'business') {
      sql += ` AND b.business_id = ?`;
      params.push(req.user.id);
    } else if (req.user.role === 'store_owner') {
      sql += ` AND b.owner_id = ?`;
      params.push(req.user.id);
    }

    if (status && status !== 'All') {
      sql += ` AND b.status = ?`;
      params.push(status);
    }

    if (dispute_status && dispute_status !== 'All') {
      sql += ` AND b.dispute_status = ?`;
      params.push(dispute_status);
    }

    sql += ` ORDER BY b.created_at DESC, b.id DESC`;

    const rows = db.prepare(sql).all(...params).map((row) => {
      let photos = [];
      try {
        photos = JSON.parse(row.warehouse_photos || '[]');
      } catch {
        photos = [];
      }
      return { ...row, warehouse_photos: photos };
    });

    return res.json({ bookings: rows });
  } catch (err) {
    console.error('List bookings error:', err);
    return res.status(500).json({ error: 'Failed to fetch bookings.' });
  }
});

router.get('/:id', requireAuth, (req, res) => {
  try {
    const db = getDb();
    const booking = db
      .prepare(
        `SELECT b.*,
                w.name AS warehouse_name, w.store_code, w.locality AS warehouse_locality,
                w.city AS warehouse_city, w.address AS warehouse_address, w.storage_type,
                bu.name AS business_contact, bu.company_name AS business_company, bu.phone AS business_phone,
                ou.name AS owner_name, ou.company_name AS owner_company, ou.phone AS owner_phone
         FROM bookings b
         JOIN warehouses w ON b.warehouse_id = w.id
         JOIN users bu ON b.business_id = bu.id
         JOIN users ou ON b.owner_id = ou.id
         WHERE b.id = ?`
      )
      .get(Number(req.params.id));

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    const canAccess =
      req.user.role === 'admin' ||
      booking.business_id === req.user.id ||
      booking.owner_id === req.user.id;

    if (!canAccess) {
      return res.status(403).json({ error: 'Not authorized to view this booking.' });
    }

    return res.json({ booking });
  } catch (err) {
    console.error('Get booking error:', err);
    return res.status(500).json({ error: 'Failed to load booking.' });
  }
});

// Structured booking lifecycle transition:
// Requested -> Approved / Rejected / Cancelled
// Approved -> Active / Cancelled
// Active -> Completed
router.patch('/:id/status', requireAuth, (req, res) => {
  try {
    const { status: nextStatus, owner_notes } = req.body || {};
    const db = getDb();
    const id = Number(req.params.id);

    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    const isOwner = req.user.role === 'store_owner' && booking.owner_id === req.user.id;
    const isBusiness = req.user.role === 'business' && booking.business_id === req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isBusiness && !isAdmin) {
      return res.status(403).json({ error: 'Not authorized to update this booking.' });
    }

    const allowedTransitions = {
      Requested: ['Approved', 'Rejected', 'Cancelled'],
      Approved: ['Active', 'Cancelled'],
      Active: ['Completed'],
      Rejected: [],
      Completed: [],
      Cancelled: []
    };

    if (!allowedTransitions[booking.status]?.includes(nextStatus)) {
      return res.status(400).json({
        error: `Cannot transition booking from "${booking.status}" to "${nextStatus}".`
      });
    }

    if (['Approved', 'Rejected'].includes(nextStatus) && !isOwner && !isAdmin) {
      return res.status(403).json({ error: 'Only the store owner or admin can approve or reject requests.' });
    }

    if (nextStatus === 'Cancelled' && !isBusiness && !isAdmin) {
      return res.status(403).json({ error: 'Only the requesting business or admin can cancel a booking.' });
    }

    if (['Active', 'Completed'].includes(nextStatus) && !isOwner && !isAdmin && !(isBusiness && nextStatus === 'Active')) {
      return res.status(403).json({ error: 'Not authorized for this status transition.' });
    }

    const warehouse = db.prepare('SELECT * FROM warehouses WHERE id = ?').get(booking.warehouse_id);

    db.exec('BEGIN');
    try {
      let nextPaymentStatus = booking.payment_status;

      if (booking.status === 'Requested' && nextStatus === 'Approved') {
        if (
          warehouse.available_sqft < booking.requested_sqft ||
          warehouse.available_units < booking.requested_units
        ) {
          db.exec('ROLLBACK');
          return res.status(409).json({
            error: 'Insufficient remaining warehouse capacity to approve this booking.'
          });
        }

        db.prepare(
          `UPDATE warehouses
           SET available_sqft = available_sqft - ?,
               available_units = available_units - ?,
               updated_at = datetime('now')
           WHERE id = ?`
        ).run(booking.requested_sqft, booking.requested_units, warehouse.id);

        syncWarehouseAvailability(db, warehouse.id);
        if (nextPaymentStatus === 'Pending') {
          nextPaymentStatus = 'Invoiced';
        }
      }

      // Restore reserved capacity if Approved booking is Cancelled, or Active booking is Completed
      if (
        (booking.status === 'Approved' && nextStatus === 'Cancelled') ||
        (booking.status === 'Active' && nextStatus === 'Completed')
      ) {
        const restoredSqft = Math.min(
          warehouse.total_sqft,
          warehouse.available_sqft + booking.requested_sqft
        );
        const restoredUnits = Math.min(
          warehouse.total_units,
          warehouse.available_units + booking.requested_units
        );

        db.prepare(
          `UPDATE warehouses
           SET available_sqft = ?,
               available_units = ?,
               updated_at = datetime('now')
           WHERE id = ?`
        ).run(restoredSqft, restoredUnits, warehouse.id);

        syncWarehouseAvailability(db, warehouse.id);
      }

      db.prepare(
        `UPDATE bookings
         SET status = ?, payment_status = ?, owner_notes = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).run(
        nextStatus,
        nextPaymentStatus,
        owner_notes !== undefined ? String(owner_notes).trim() : booking.owner_notes,
        id
      );

      db.exec('COMMIT');
    } catch (txErr) {
      db.exec('ROLLBACK');
      throw txErr;
    }

    const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
    return res.json({
      message: `Booking moved to ${nextStatus}.`,
      booking: updated
    });
  } catch (err) {
    console.error('Update booking status error:', err);
    return res.status(500).json({ error: 'Failed to update booking status.' });
  }
});

// Update payment status
router.patch('/:id/payment', requireAuth, (req, res) => {
  try {
    const { payment_status } = req.body || {};
    if (!['Pending', 'Invoiced', 'Paid', 'Refunded'].includes(payment_status)) {
      return res.status(400).json({ error: 'Invalid payment status.' });
    }

    const db = getDb();
    const id = Number(req.params.id);
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    const canUpdate =
      req.user.role === 'admin' ||
      booking.owner_id === req.user.id ||
      (booking.business_id === req.user.id && payment_status === 'Paid');

    if (!canUpdate) {
      return res.status(403).json({ error: 'Not authorized to update payment status.' });
    }

    db.prepare(
      `UPDATE bookings SET payment_status = ?, updated_at = datetime('now') WHERE id = ?`
    ).run(payment_status, id);

    const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
    return res.json({ message: `Payment status updated to ${payment_status}.`, booking: updated });
  } catch (err) {
    console.error('Payment update error:', err);
    return res.status(500).json({ error: 'Failed to update payment status.' });
  }
});

// Raise a dispute
router.post('/:id/dispute', requireAuth, (req, res) => {
  try {
    const { reason } = req.body || {};
    if (!reason || String(reason).trim().length < 5) {
      return res.status(400).json({ error: 'Please provide a clear dispute reason (at least 5 characters).' });
    }

    const db = getDb();
    const id = Number(req.params.id);
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    if (
      req.user.role !== 'admin' &&
      booking.business_id !== req.user.id &&
      booking.owner_id !== req.user.id
    ) {
      return res.status(403).json({ error: 'Not authorized to raise a dispute on this booking.' });
    }

    db.prepare(
      `UPDATE bookings
       SET dispute_status = 'Open', dispute_reason = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(String(reason).trim(), id);

    const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
    return res.json({ message: 'Dispute flagged for admin review.', booking: updated });
  } catch (err) {
    console.error('Raise dispute error:', err);
    return res.status(500).json({ error: 'Failed to raise dispute.' });
  }
});

export default router;
