import express from 'express';
import { getDb } from '../db/database.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.use(requireAuth, requireRole('admin'));

// Platform KPIs and analytics
router.get('/analytics', (_req, res) => {
  try {
    const db = getDb();

    const warehouseStats = db
      .prepare(
        `SELECT
           COUNT(*) AS total_warehouses,
           SUM(CASE WHEN verification_status = 'verified' THEN 1 ELSE 0 END) AS verified_warehouses,
           SUM(CASE WHEN verification_status = 'pending' THEN 1 ELSE 0 END) AS pending_warehouses,
           SUM(CASE WHEN availability_status != 'unavailable' AND verification_status = 'verified' THEN 1 ELSE 0 END) AS active_available_warehouses,
           COALESCE(SUM(total_sqft), 0) AS total_sqft_listed,
           COALESCE(SUM(available_sqft), 0) AS total_sqft_available,
           COALESCE(ROUND(AVG(avg_delivery_reduction_pct), 1), 0) AS avg_delivery_reduction_pct
         FROM warehouses`
      )
      .get();

    const userStats = db
      .prepare(
        `SELECT
           SUM(CASE WHEN role = 'store_owner' THEN 1 ELSE 0 END) AS total_owners,
           SUM(CASE WHEN role = 'store_owner' AND is_verified = 1 THEN 1 ELSE 0 END) AS verified_owners,
           SUM(CASE WHEN role = 'store_owner' AND is_verified = 0 THEN 1 ELSE 0 END) AS pending_owners,
           SUM(CASE WHEN role = 'business' THEN 1 ELSE 0 END) AS total_businesses
         FROM users`
      )
      .get();

    const bookingStats = db
      .prepare(
        `SELECT
           COUNT(*) AS total_bookings,
           SUM(CASE WHEN status = 'Requested' THEN 1 ELSE 0 END) AS requested_count,
           SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) AS approved_count,
           SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END) AS active_count,
           SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed_count,
           SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) AS rejected_count,
           SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) AS cancelled_count,
           SUM(CASE WHEN dispute_status = 'Open' THEN 1 ELSE 0 END) AS open_disputes_count,
           COALESCE(ROUND(AVG(duration_days), 1), 0) AS avg_booking_duration_days,
           COALESCE(SUM(CASE WHEN status IN ('Approved', 'Active', 'Completed') THEN total_amount ELSE 0 END), 0) AS total_gmv
         FROM bookings`
      )
      .get();

    const totalSqft = warehouseStats.total_sqft_listed || 0;
    const utilizedSqft = Math.max(0, totalSqft - (warehouseStats.total_sqft_available || 0));
    const warehouseUtilizationRate =
      totalSqft > 0 ? Number(((utilizedSqft / totalSqft) * 100).toFixed(1)) : 0;

    const totalBookings = bookingStats.total_bookings || 0;
    const activeAndApproved = (bookingStats.active_count || 0) + (bookingStats.approved_count || 0);
    const activeBookingRate =
      totalBookings > 0 ? Number(((activeAndApproved / totalBookings) * 100).toFixed(1)) : 0;

    const cityBreakdown = db
      .prepare(
        `SELECT w.city,
                COUNT(DISTINCT w.id) AS warehouse_count,
                COALESCE(SUM(w.total_sqft), 0) AS total_sqft,
                COALESCE(SUM(w.available_sqft), 0) AS available_sqft,
                COUNT(b.id) AS booking_count
         FROM warehouses w
         LEFT JOIN bookings b ON b.warehouse_id = w.id
         GROUP BY w.city
         ORDER BY warehouse_count DESC`
      )
      .all();

    return res.json({
      kpis: {
        listedMicroWarehouses: warehouseStats.total_warehouses || 0,
        verifiedMicroWarehouses: warehouseStats.verified_warehouses || 0,
        pendingWarehouses: warehouseStats.pending_warehouses || 0,
        activeAvailableWarehouses: warehouseStats.active_available_warehouses || 0,
        totalOwners: userStats.total_owners || 0,
        verifiedOwners: userStats.verified_owners || 0,
        pendingOwners: userStats.pending_owners || 0,
        totalBusinesses: userStats.total_businesses || 0,
        totalBookings,
        activeBookingRate,
        avgBookingDurationDays: bookingStats.avg_booking_duration_days || 0,
        warehouseUtilizationRate,
        avgDeliveryTimeReductionPct: warehouseStats.avg_delivery_reduction_pct || 0,
        totalGmv: bookingStats.total_gmv || 0,
        openDisputesCount: bookingStats.open_disputes_count || 0
      },
      bookingBreakdown: {
        Requested: bookingStats.requested_count || 0,
        Approved: bookingStats.approved_count || 0,
        Active: bookingStats.active_count || 0,
        Completed: bookingStats.completed_count || 0,
        Rejected: bookingStats.rejected_count || 0,
        Cancelled: bookingStats.cancelled_count || 0
      },
      cityBreakdown
    });
  } catch (err) {
    console.error('Admin analytics error:', err);
    return res.status(500).json({ error: 'Failed to load admin analytics.' });
  }
});

// List store owners for verification
router.get('/owners', (_req, res) => {
  try {
    const db = getDb();
    const owners = db
      .prepare(
        `SELECT u.id, u.name, u.email, u.phone, u.company_name, u.gst_number, u.city,
                u.business_type, u.is_verified, u.verification_notes, u.created_at,
                COUNT(w.id) AS listing_count
         FROM users u
         LEFT JOIN warehouses w ON w.owner_id = u.id
         WHERE u.role = 'store_owner'
         GROUP BY u.id
         ORDER BY u.is_verified ASC, u.created_at DESC`
      )
      .all();

    return res.json({ owners });
  } catch (err) {
    console.error('Admin owners error:', err);
    return res.status(500).json({ error: 'Failed to load store owners.' });
  }
});

// Verify or unverify store owner
router.patch('/owners/:id/verify', (req, res) => {
  try {
    const { is_verified, verification_notes = '' } = req.body || {};
    const db = getDb();
    const id = Number(req.params.id);
    const owner = db.prepare(`SELECT * FROM users WHERE id = ? AND role = 'store_owner'`).get(id);
    if (!owner) {
      return res.status(404).json({ error: 'Store owner not found.' });
    }

    const verifiedVal = is_verified ? 1 : 0;
    db.prepare(
      `UPDATE users SET is_verified = ?, verification_notes = ? WHERE id = ?`
    ).run(verifiedVal, String(verification_notes).trim(), id);

    const updated = db
      .prepare(
        `SELECT id, name, email, role, phone, company_name, gst_number, city, business_type, is_verified, verification_notes
         FROM users WHERE id = ?`
      )
      .get(id);

    return res.json({
      message: verifiedVal ? 'Store owner verified.' : 'Store owner verification revoked.',
      owner: updated
    });
  } catch (err) {
    console.error('Verify owner error:', err);
    return res.status(500).json({ error: 'Failed to update store owner verification.' });
  }
});

// All warehouses for admin moderation
router.get('/warehouses', (_req, res) => {
  try {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT w.*, u.name AS owner_name, u.email AS owner_email, u.is_verified AS owner_verified
         FROM warehouses w
         JOIN users u ON w.owner_id = u.id
         ORDER BY
           CASE w.verification_status WHEN 'pending' THEN 0 WHEN 'verified' THEN 1 ELSE 2 END,
           w.created_at DESC`
      )
      .all()
      .map((row) => ({
        ...row,
        amenities: JSON.parse(row.amenities || '[]'),
        photos: JSON.parse(row.photos || '[]')
      }));

    return res.json({ warehouses: rows });
  } catch (err) {
    console.error('Admin warehouses error:', err);
    return res.status(500).json({ error: 'Failed to load warehouses for moderation.' });
  }
});

// Verify or reject a micro-warehouse listing
router.patch('/warehouses/:id/verify', (req, res) => {
  try {
    const { verification_status, verification_notes = '' } = req.body || {};
    if (!['verified', 'rejected', 'pending'].includes(verification_status)) {
      return res.status(400).json({ error: 'Invalid verification status.' });
    }

    const db = getDb();
    const id = Number(req.params.id);
    const warehouse = db.prepare('SELECT * FROM warehouses WHERE id = ?').get(id);
    if (!warehouse) {
      return res.status(404).json({ error: 'Micro-warehouse not found.' });
    }

    db.prepare(
      `UPDATE warehouses
       SET verification_status = ?, verification_notes = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(verification_status, String(verification_notes).trim(), id);

    // If verifying a listing, also verify the owner account if not yet verified
    if (verification_status === 'verified') {
      db.prepare(`UPDATE users SET is_verified = 1 WHERE id = ? AND is_verified = 0`).run(
        warehouse.owner_id
      );
    }

    const updated = db.prepare('SELECT * FROM warehouses WHERE id = ?').get(id);
    return res.json({
      message: `Warehouse marked as ${verification_status}.`,
      warehouse: updated
    });
  } catch (err) {
    console.error('Verify warehouse error:', err);
    return res.status(500).json({ error: 'Failed to update warehouse verification.' });
  }
});

// Resolve booking dispute
router.patch('/disputes/:id/resolve', (req, res) => {
  try {
    const { dispute_resolution, payment_status } = req.body || {};
    if (!dispute_resolution || String(dispute_resolution).trim().length < 5) {
      return res.status(400).json({ error: 'Please provide resolution remarks.' });
    }

    const db = getDb();
    const id = Number(req.params.id);
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    const nextPayment =
      payment_status && ['Pending', 'Invoiced', 'Paid', 'Refunded'].includes(payment_status)
        ? payment_status
        : booking.payment_status;

    db.prepare(
      `UPDATE bookings
       SET dispute_status = 'Resolved',
           dispute_resolution = ?,
           payment_status = ?,
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(String(dispute_resolution).trim(), nextPayment, id);

    const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
    return res.json({ message: 'Dispute resolved.', booking: updated });
  } catch (err) {
    console.error('Resolve dispute error:', err);
    return res.status(500).json({ error: 'Failed to resolve dispute.' });
  }
});

export default router;
