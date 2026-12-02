import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle,
  XCircle,
  Play,
  Flag,
  CreditCard,
  AlertTriangle
} from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { BookingStatusBadge, PaymentStatusBadge } from '../components/StatusBadge.jsx';
import BookingTimeline from '../components/BookingTimeline.jsx';

export default function BookingsPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [disputeBookingId, setDisputeBookingId] = useState(null);
  const [disputeReason, setDisputeReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadBookings() {
    setLoading(true);
    try {
      const qs = statusFilter !== 'All' ? `?status=${statusFilter}` : '';
      const res = await apiRequest(`/api/bookings${qs}`);
      setBookings(res.bookings || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBookings();
  }, [statusFilter]);

  async function updateStatus(id, status) {
    setError('');
    setMessage('');
    try {
      await apiRequest(`/api/bookings/${id}/status`, {
        method: 'PATCH',
        body: { status }
      });
      setMessage(`Booking status updated to ${status}.`);
      loadBookings();
    } catch (err) {
      setError(err.message);
    }
  }

  async function markPaid(id) {
    setError('');
    setMessage('');
    try {
      await apiRequest(`/api/bookings/${id}/payment`, {
        method: 'PATCH',
        body: { payment_status: 'Paid' }
      });
      setMessage('Payment marked as Paid.');
      loadBookings();
    } catch (err) {
      setError(err.message);
    }
  }

  async function submitDispute(e) {
    e.preventDefault();
    if (!disputeBookingId) return;
    setError('');
    setMessage('');
    try {
      await apiRequest(`/api/bookings/${disputeBookingId}/dispute`, {
        method: 'POST',
        body: { reason: disputeReason }
      });
      setMessage('Dispute submitted to platform admin.');
      setDisputeBookingId(null);
      setDisputeReason('');
      loadBookings();
    } catch (err) {
      setError(err.message);
    }
  }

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
          <h1>Booking Lifecycle &amp; Lease Management</h1>
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
            Track every storage booking across Requested → Approved → Active → Completed stages.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {['All', 'Requested', 'Approved', 'Active', 'Completed', 'Rejected', 'Cancelled'].map(
            (st) => (
              <button
                key={st}
                type="button"
                className={`btn btn-sm ${statusFilter === st ? 'btn-secondary' : 'btn-outline'}`}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </button>
            )
          )}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {disputeBookingId && (
        <form onSubmit={submitDispute} className="card card-pad" style={{ marginBottom: '1.25rem' }}>
          <h3 style={{ fontSize: '1.05rem' }}>Raise Dispute for Admin Resolution</h3>
          <div className="form-group" style={{ marginBottom: '0.75rem' }}>
            <textarea
              className="textarea"
              required
              minLength={5}
              rows={2}
              value={disputeReason}
              onChange={(e) => setDisputeReason(e.target.value)}
              placeholder="Describe the access, capacity, temperature, or billing issue..."
            />
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="submit" className="btn btn-amber btn-sm">
              Submit Dispute
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setDisputeBookingId(null);
                setDisputeReason('');
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="card card-pad">Loading bookings...</div>
      ) : bookings.length === 0 ? (
        <div className="card card-pad">
          <h3>No bookings match this filter</h3>
          {user?.role === 'business' && (
            <Link to="/discover" className="btn btn-primary btn-sm">
              Discover Micro-Warehouses
            </Link>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {bookings.map((b) => {
            const isOwnerOrAdmin = user?.role === 'store_owner' || user?.role === 'admin';
            const isBizOrAdmin = user?.role === 'business' || user?.role === 'admin';

            return (
              <div key={b.id} className="card card-pad">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    flexWrap: 'wrap',
                    gap: '1rem',
                    marginBottom: '0.75rem'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                      <span className="mono" style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                        {b.booking_code}
                      </span>
                      <BookingStatusBadge status={b.status} />
                      <PaymentStatusBadge status={b.payment_status} />
                      {b.dispute_status !== 'None' && (
                        <span
                          className={`badge ${
                            b.dispute_status === 'Open' ? 'badge-red' : 'badge-green'
                          }`}
                        >
                          Dispute: {b.dispute_status}
                        </span>
                      )}
                    </div>
                    <h3 style={{ marginTop: '0.35rem', marginBottom: '0.15rem' }}>
                      <Link to={`/warehouses/${b.warehouse_id}`} style={{ color: 'var(--teal-dark)' }}>
                        {b.warehouse_name}
                      </Link>
                    </h3>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      {b.warehouse_locality}, {b.warehouse_city} · Partner:{' '}
                      <strong>{b.business_company || b.business_contact}</strong> · Owner:{' '}
                      <strong>{b.owner_company || b.owner_name}</strong>
                    </div>
                  </div>

                  <div className="tabular" style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--navy)' }}>
                      ₹{b.total_amount.toLocaleString('en-IN')}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      {b.requested_sqft} sq.ft · {b.requested_units} units · {b.pricing_plan}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      {b.start_date} → {b.end_date} ({b.duration_days} days)
                    </div>
                  </div>
                </div>

                <BookingTimeline status={b.status} />

                {(b.business_notes || b.owner_notes || b.dispute_reason) && (
                  <div
                    style={{
                      marginTop: '0.85rem',
                      padding: '0.75rem',
                      background: 'var(--surface-muted)',
                      borderRadius: '8px',
                      fontSize: '0.85rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.25rem'
                    }}
                  >
                    <div>
                      <strong>Goods:</strong> {b.goods_category}
                    </div>
                    {b.business_notes && (
                      <div>
                        <strong>Logistics Notes:</strong> {b.business_notes}
                      </div>
                    )}
                    {b.owner_notes && (
                      <div>
                        <strong>Owner Notes:</strong> {b.owner_notes}
                      </div>
                    )}
                    {b.dispute_reason && (
                      <div style={{ color: 'var(--red)' }}>
                        <strong>Dispute:</strong> {b.dispute_reason}
                        {b.dispute_resolution ? ` — Resolution: ${b.dispute_resolution}` : ''}
                      </div>
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.9rem' }}>
                  {isOwnerOrAdmin && b.status === 'Requested' && (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => updateStatus(b.id, 'Approved')}
                      >
                        <CheckCircle size={14} /> Approve Request
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => updateStatus(b.id, 'Rejected')}
                      >
                        <XCircle size={14} /> Reject
                      </button>
                    </>
                  )}

                  {b.status === 'Approved' && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => updateStatus(b.id, 'Active')}
                    >
                      <Play size={14} /> Start Active Lease
                    </button>
                  )}

                  {isOwnerOrAdmin && b.status === 'Active' && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => updateStatus(b.id, 'Completed')}
                    >
                      <Flag size={14} /> Mark Completed
                    </button>
                  )}

                  {isBizOrAdmin && ['Requested', 'Approved'].includes(b.status) && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => updateStatus(b.id, 'Cancelled')}
                    >
                      Cancel Booking
                    </button>
                  )}

                  {['Approved', 'Active', 'Completed'].includes(b.status) &&
                    b.payment_status !== 'Paid' && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => markPaid(b.id)}
                      >
                        <CreditCard size={14} /> Record Payment
                      </button>
                    )}

                  {b.dispute_status === 'None' && user?.role !== 'admin' && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setDisputeBookingId(b.id)}
                    >
                      <AlertTriangle size={14} /> Raise Dispute
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
