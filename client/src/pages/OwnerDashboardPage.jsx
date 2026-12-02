import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusCircle,
  Edit3,
  CheckCircle,
  XCircle,
  Play,
  Flag,
  Warehouse,
  IndianRupee,
  Gauge
} from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import {
  AvailabilityBadge,
  VerificationBadge,
  BookingStatusBadge,
  PaymentStatusBadge
} from '../components/StatusBadge.jsx';

export default function OwnerDashboardPage() {
  const { user } = useAuth();
  const [warehouses, setWarehouses] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function loadData() {
    setLoading(true);
    try {
      const [whRes, bkRes] = await Promise.all([
        apiRequest('/api/warehouses/owner/mine'),
        apiRequest('/api/bookings')
      ]);
      setWarehouses(whRes.warehouses || []);
      setBookings(bkRes.bookings || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleAvailabilityChange(id, availability_status) {
    setError('');
    setMessage('');
    try {
      await apiRequest(`/api/warehouses/${id}/availability`, {
        method: 'PATCH',
        body: { availability_status }
      });
      setMessage(`Availability updated to "${availability_status}".`);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleBookingTransition(bookingId, status) {
    setError('');
    setMessage('');
    try {
      const notes =
        status === 'Approved'
          ? 'Approved by store owner. Bay ready for handover.'
          : status === 'Rejected'
            ? 'Slot unavailable for requested window.'
            : undefined;

      await apiRequest(`/api/bookings/${bookingId}/status`, {
        method: 'PATCH',
        body: { status, owner_notes: notes }
      });
      setMessage(`Booking updated to ${status}.`);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  const totalSqft = warehouses.reduce((sum, w) => sum + w.total_sqft, 0);
  const availSqft = warehouses.reduce((sum, w) => sum + w.available_sqft, 0);
  const utilization = totalSqft > 0 ? Math.round(((totalSqft - availSqft) / totalSqft) * 100) : 0;
  const pendingRequests = bookings.filter((b) => b.status === 'Requested');
  const earnedRevenue = bookings
    .filter((b) => ['Approved', 'Active', 'Completed'].includes(b.status))
    .reduce((sum, b) => sum + b.total_amount, 0);

  return (
    <div className="container page-shell">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.25rem'
        }}
      >
        <div>
          <h1>Store Owner Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
            {user?.company_name || user?.name} · Manage micro-warehouse capacity &amp; incoming requests
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
          <VerificationBadge status={user?.is_verified ? 'verified' : 'pending'} />
          <Link to="/owner/listings/new" className="btn btn-primary">
            <PlusCircle size={16} /> Add Micro-Warehouse
          </Link>
        </div>
      </div>

      {!user?.is_verified && (
        <div className="alert alert-warn">
          Your store owner account is pending admin verification. Newly submitted listings will go
          live on search once verified by an administrator.
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">
            Listed Store Hubs <Warehouse size={16} color="#0d9488" />
          </span>
          <span className="kpi-value">{warehouses.length}</span>
          <span className="kpi-sub">
            {warehouses.filter((w) => w.verification_status === 'verified').length} verified on map
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">
            Pending Requests <CheckCircle size={16} color="#d97706" />
          </span>
          <span className="kpi-value">{pendingRequests.length}</span>
          <span className="kpi-sub">awaiting approval</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">
            Space Utilization <Gauge size={16} color="#2563eb" />
          </span>
          <span className="kpi-value">{utilization}%</span>
          <span className="kpi-sub">
            {totalSqft - availSqft} / {totalSqft} sq.ft leased
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">
            Projected Revenue <IndianRupee size={16} color="#059669" />
          </span>
          <span className="kpi-value">₹{earnedRevenue.toLocaleString('en-IN')}</span>
          <span className="kpi-sub">across confirmed bookings</span>
        </div>
      </div>

      {/* Incoming Booking Requests */}
      <div className="card card-pad" style={{ marginBottom: '1.5rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '0.9rem'
          }}
        >
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Incoming &amp; Active Booking Requests</h2>
          <Link to="/bookings" className="btn btn-outline btn-sm">
            Full Lifecycle Console
          </Link>
        </div>

        {loading ? (
          <div>Loading requests...</div>
        ) : bookings.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
            No booking requests received yet.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Warehouse</th>
                  <th>Logistics Partner</th>
                  <th>Space &amp; Dates</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <strong className="mono">{b.booking_code}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {b.goods_category}
                      </div>
                    </td>
                    <td>
                      <strong>{b.warehouse_name}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {b.warehouse_locality}
                      </div>
                    </td>
                    <td>
                      <strong>{b.business_company || b.business_contact}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {b.business_phone}
                      </div>
                    </td>
                    <td className="tabular">
                      <strong>
                        {b.requested_sqft} sq.ft · {b.requested_units} units
                      </strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {b.start_date} → {b.end_date} ({b.duration_days}d)
                      </div>
                    </td>
                    <td className="tabular">
                      <strong>₹{b.total_amount.toLocaleString('en-IN')}</strong>
                      <div style={{ marginTop: '0.2rem' }}>
                        <PaymentStatusBadge status={b.payment_status} />
                      </div>
                    </td>
                    <td>
                      <BookingStatusBadge status={b.status} />
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                        {b.status === 'Requested' && (
                          <>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleBookingTransition(b.id, 'Approved')}
                            >
                              <CheckCircle size={13} /> Approve
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleBookingTransition(b.id, 'Rejected')}
                            >
                              <XCircle size={13} /> Reject
                            </button>
                          </>
                        )}
                        {b.status === 'Approved' && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleBookingTransition(b.id, 'Active')}
                          >
                            <Play size={13} /> Mark Active
                          </button>
                        )}
                        {b.status === 'Active' && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleBookingTransition(b.id, 'Completed')}
                          >
                            <Flag size={13} /> Complete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Store Owner's Listings */}
      <div className="card card-pad">
        <h2 style={{ fontSize: '1.15rem', marginBottom: '0.9rem' }}>Your Micro-Warehouse Listings</h2>
        {warehouses.length === 0 ? (
          <div>
            <p style={{ color: 'var(--text-secondary)' }}>
              You haven&apos;t listed any store spaces yet.
            </p>
            <Link to="/owner/listings/new" className="btn btn-primary btn-sm">
              Create Your First Listing
            </Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Hub</th>
                  <th>Storage &amp; Capacity</th>
                  <th>Pricing (D / W / M)</th>
                  <th>Verification</th>
                  <th>Availability</th>
                  <th>Manage</th>
                </tr>
              </thead>
              <tbody>
                {warehouses.map((w) => (
                  <tr key={w.id}>
                    <td>
                      <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {w.store_code}
                      </span>
                      <div>
                        <Link to={`/warehouses/${w.id}`} style={{ fontWeight: 700, color: 'var(--teal-dark)' }}>
                          {w.name}
                        </Link>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {w.locality}, {w.city}
                      </div>
                    </td>
                    <td className="tabular">
                      <span className="badge badge-slate">{w.storage_type}</span>
                      <div style={{ marginTop: '0.3rem', fontSize: '0.84rem' }}>
                        <strong>{w.available_sqft}</strong> / {w.total_sqft} sq.ft ({w.available_units}{' '}
                        units free)
                      </div>
                    </td>
                    <td className="tabular">
                      ₹{w.price_daily} / ₹{w.price_weekly} / ₹{w.price_monthly}
                    </td>
                    <td>
                      <VerificationBadge status={w.verification_status} />
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                        <AvailabilityBadge status={w.availability_status} />
                        <select
                          className="select"
                          style={{ padding: '0.28rem 0.45rem', fontSize: '0.8rem', width: '130px' }}
                          value={w.availability_status}
                          onChange={(e) => handleAvailabilityChange(w.id, e.target.value)}
                        >
                          <option value="available">Available</option>
                          <option value="limited">Limited Space</option>
                          <option value="unavailable">Unavailable</option>
                        </select>
                      </div>
                    </td>
                    <td>
                      <Link to={`/owner/listings/${w.id}/edit`} className="btn btn-outline btn-sm">
                        <Edit3 size={13} /> Edit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
