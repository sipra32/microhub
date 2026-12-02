import { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Warehouse,
  TrendingUp,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { apiRequest } from '../api/client.js';
import {
  VerificationBadge,
  BookingStatusBadge,
  PaymentStatusBadge
} from '../components/StatusBadge.jsx';

export default function AdminDashboardPage() {
  const [analytics, setAnalytics] = useState(null);
  const [owners, setOwners] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [activeTab, setActiveTab] = useState('listings');
  const [resolutionText, setResolutionText] = useState({});
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function loadAll() {
    setLoading(true);
    try {
      const [anRes, owRes, whRes, bkRes] = await Promise.all([
        apiRequest('/api/admin/analytics'),
        apiRequest('/api/admin/owners'),
        apiRequest('/api/admin/warehouses'),
        apiRequest('/api/bookings')
      ]);
      setAnalytics(anRes);
      setOwners(owRes.owners || []);
      setWarehouses(whRes.warehouses || []);
      setBookings(bkRes.bookings || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function verifyWarehouse(id, verification_status) {
    setError('');
    setMessage('');
    try {
      await apiRequest(`/api/admin/warehouses/${id}/verify`, {
        method: 'PATCH',
        body: {
          verification_status,
          verification_notes:
            verification_status === 'verified'
              ? 'Verified via admin ops checklist'
              : 'Rejected during compliance review'
        }
      });
      setMessage(`Listing marked as ${verification_status}.`);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function verifyOwner(id, is_verified) {
    setError('');
    setMessage('');
    try {
      await apiRequest(`/api/admin/owners/${id}/verify`, {
        method: 'PATCH',
        body: {
          is_verified,
          verification_notes: is_verified ? 'KYC approved by admin' : 'Verification paused'
        }
      });
      setMessage(is_verified ? 'Store owner verified.' : 'Store owner verification revoked.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function resolveDispute(id) {
    const text = resolutionText[id];
    if (!text || text.trim().length < 5) {
      setError('Enter resolution notes (min 5 characters) before resolving.');
      return;
    }
    setError('');
    setMessage('');
    try {
      await apiRequest(`/api/admin/disputes/${id}/resolve`, {
        method: 'PATCH',
        body: { dispute_resolution: text }
      });
      setMessage('Dispute marked as resolved.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  const kpis = analytics?.kpis;
  const openDisputes = bookings.filter((b) => b.dispute_status === 'Open');

  return (
    <div className="container page-shell">
      <div style={{ marginBottom: '1.25rem' }}>
        <h1>Admin Operations &amp; Platform Analytics</h1>
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
          Verify store owners &amp; micro-warehouse listings, monitor KPIs, and resolve booking disputes.
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {loading || !kpis ? (
        <div className="card card-pad">Loading platform analytics...</div>
      ) : (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <span className="kpi-label">
                Listed Micro-Warehouses <Warehouse size={16} color="#0d9488" />
              </span>
              <span className="kpi-value">{kpis.listedMicroWarehouses}</span>
              <span className="kpi-sub">
                {kpis.verifiedMicroWarehouses} verified · {kpis.pendingWarehouses} pending
              </span>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">
                Active Booking Rate <TrendingUp size={16} color="#2563eb" />
              </span>
              <span className="kpi-value">{kpis.activeBookingRate}%</span>
              <span className="kpi-sub">{kpis.totalBookings} total bookings</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">
                Avg Booking Duration <Clock size={16} color="#d97706" />
              </span>
              <span className="kpi-value">{kpis.avgBookingDurationDays} days</span>
              <span className="kpi-sub">GMV: ₹{kpis.totalGmv.toLocaleString('en-IN')}</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">
                Warehouse Utilization <ShieldCheck size={16} color="#059669" />
              </span>
              <span className="kpi-value">{kpis.warehouseUtilizationRate}%</span>
              <span className="kpi-sub">
                -{kpis.avgDeliveryTimeReductionPct}% avg delivery time
              </span>
            </div>
          </div>

          {/* City Distribution & Booking Breakdown */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '1.15rem',
              marginBottom: '1.5rem'
            }}
          >
            <div className="card card-pad">
              <h3 style={{ fontSize: '1.05rem', marginBottom: '0.8rem' }}>City Network Coverage</h3>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>City</th>
                      <th>Hubs</th>
                      <th>Total Sq.Ft</th>
                      <th>Bookings</th>
                    </tr>
                  </thead>
                  <tbody className="tabular">
                    {(analytics.cityBreakdown || []).map((row) => (
                      <tr key={row.city}>
                        <td>
                          <strong>{row.city}</strong>
                        </td>
                        <td>{row.warehouse_count}</td>
                        <td>{row.total_sqft.toLocaleString('en-IN')}</td>
                        <td>{row.booking_count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card card-pad">
              <h3 style={{ fontSize: '1.05rem', marginBottom: '0.8rem' }}>Booking Stage Breakdown</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                {Object.entries(analytics.bookingBreakdown || {}).map(([stage, count]) => {
                  const pct =
                    kpis.totalBookings > 0 ? Math.round((count / kpis.totalBookings) * 100) : 0;
                  return (
                    <div key={stage} className="tabular">
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '0.85rem',
                          marginBottom: '0.2rem'
                        }}
                      >
                        <span>{stage}</span>
                        <strong>
                          {count} ({pct}%)
                        </strong>
                      </div>
                      <div
                        style={{
                          height: '8px',
                          background: 'var(--surface-muted)',
                          borderRadius: '999px',
                          overflow: 'hidden'
                        }}
                      >
                        <div
                          style={{
                            width: `${pct}%`,
                            height: '100%',
                            background: stage === 'Rejected' ? 'var(--red)' : 'var(--teal)'
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Moderation Tabs */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            <button
              type="button"
              className={`btn btn-sm ${activeTab === 'listings' ? 'btn-secondary' : 'btn-outline'}`}
              onClick={() => setActiveTab('listings')}
            >
              Warehouse Verification ({warehouses.length})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${activeTab === 'owners' ? 'btn-secondary' : 'btn-outline'}`}
              onClick={() => setActiveTab('owners')}
            >
              Store Owners ({owners.length})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${activeTab === 'disputes' ? 'btn-secondary' : 'btn-outline'}`}
              onClick={() => setActiveTab('disputes')}
            >
              <AlertTriangle size={14} /> Disputes ({openDisputes.length} Open)
            </button>
            <button
              type="button"
              className={`btn btn-sm ${activeTab === 'bookings' ? 'btn-secondary' : 'btn-outline'}`}
              onClick={() => setActiveTab('bookings')}
            >
              All Bookings ({bookings.length})
            </button>
          </div>

          {activeTab === 'listings' && (
            <div className="card card-pad table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Listing</th>
                    <th>Owner</th>
                    <th>Capacity &amp; Price</th>
                    <th>Status</th>
                    <th>Actions</th>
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
                          <strong>{w.name}</strong>
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {w.locality}, {w.city}
                        </div>
                      </td>
                      <td>
                        <strong>{w.owner_name}</strong>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {w.owner_email}
                        </div>
                      </td>
                      <td className="tabular">
                        {w.total_sqft} sq.ft · {w.storage_type}
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          ₹{w.price_daily}/day · ₹{w.price_monthly}/mo
                        </div>
                      </td>
                      <td>
                        <VerificationBadge status={w.verification_status} />
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                          {w.verification_status !== 'verified' && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => verifyWarehouse(w.id, 'verified')}
                            >
                              <CheckCircle size={13} /> Verify
                            </button>
                          )}
                          {w.verification_status !== 'rejected' && (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => verifyWarehouse(w.id, 'rejected')}
                            >
                              <XCircle size={13} /> Reject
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

          {activeTab === 'owners' && (
            <div className="card card-pad table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Owner &amp; Store</th>
                    <th>Contact</th>
                    <th>City &amp; GST</th>
                    <th>Listings</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {owners.map((o) => (
                    <tr key={o.id}>
                      <td>
                        <strong>{o.name}</strong>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {o.company_name}
                        </div>
                      </td>
                      <td>
                        {o.email}
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {o.phone}
                        </div>
                      </td>
                      <td>
                        {o.city}
                        <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {o.gst_number || 'N/A'}
                        </div>
                      </td>
                      <td className="tabular">{o.listing_count}</td>
                      <td>
                        <VerificationBadge status={o.is_verified ? 'verified' : 'pending'} />
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`btn btn-sm ${o.is_verified ? 'btn-outline' : 'btn-primary'}`}
                          onClick={() => verifyOwner(o.id, !o.is_verified)}
                        >
                          {o.is_verified ? 'Revoke' : 'Verify Owner'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'disputes' && (
            <div className="card card-pad">
              {bookings.filter((b) => b.dispute_status !== 'None').length === 0 ? (
                <p style={{ margin: 0, color: 'var(--text-secondary)' }}>No disputes logged.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {bookings
                    .filter((b) => b.dispute_status !== 'None')
                    .map((b) => (
                      <div
                        key={b.id}
                        style={{
                          padding: '1rem',
                          borderRadius: '10px',
                          border: '1px solid var(--border)',
                          background: 'var(--surface-muted)'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                          <strong>
                            {b.booking_code} — {b.warehouse_name}
                          </strong>
                          <span
                            className={`badge ${
                              b.dispute_status === 'Open' ? 'badge-red' : 'badge-green'
                            }`}
                          >
                            {b.dispute_status}
                          </span>
                        </div>
                        <p style={{ margin: '0.45rem 0', fontSize: '0.9rem' }}>
                          <strong>Issue:</strong> {b.dispute_reason}
                        </p>
                        {b.dispute_status === 'Open' ? (
                          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <input
                              className="input"
                              style={{ flex: 1, minWidth: '240px' }}
                              placeholder="Enter resolution remarks..."
                              value={resolutionText[b.id] || ''}
                              onChange={(e) =>
                                setResolutionText({ ...resolutionText, [b.id]: e.target.value })
                              }
                            />
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => resolveDispute(b.id)}
                            >
                              Resolve Dispute
                            </button>
                          </div>
                        ) : (
                          <div style={{ fontSize: '0.85rem', color: '#065f46' }}>
                            <strong>Resolution:</strong> {b.dispute_resolution}
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'bookings' && (
            <div className="card card-pad table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Warehouse</th>
                    <th>Business</th>
                    <th>Dates &amp; Space</th>
                    <th>Amount</th>
                    <th>Lifecycle</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td className="mono">{b.booking_code}</td>
                      <td>{b.warehouse_name}</td>
                      <td>{b.business_company || b.business_contact}</td>
                      <td className="tabular">
                        {b.requested_sqft} sq.ft · {b.start_date} → {b.end_date}
                      </td>
                      <td className="tabular">
                        ₹{b.total_amount.toLocaleString('en-IN')}
                        <div style={{ marginTop: '0.2rem' }}>
                          <PaymentStatusBadge status={b.payment_status} />
                        </div>
                      </td>
                      <td>
                        <BookingStatusBadge status={b.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
