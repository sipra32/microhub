import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Box, Truck, IndianRupee, CheckCircle2, Save } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { BookingStatusBadge, PaymentStatusBadge } from '../components/StatusBadge.jsx';

export default function BusinessDashboardPage() {
  const { user, updateProfile } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [profile, setProfile] = useState({
    name: user?.name || '',
    company_name: user?.company_name || '',
    phone: user?.phone || '',
    city: user?.city || 'Bengaluru',
    business_type: user?.business_type || '',
    gst_number: user?.gst_number || ''
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/api/bookings')
      .then((res) => setBookings(res.bookings || []))
      .catch((err) => setError(err.message));
  }, []);

  async function handleSaveProfile(e) {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      await updateProfile(profile);
      setMessage('Company profile updated successfully.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const activeBookings = bookings.filter((b) => ['Approved', 'Active'].includes(b.status));
  const activeSqft = activeBookings.reduce((s, b) => s + b.requested_sqft, 0);
  const activeUnits = activeBookings.reduce((s, b) => s + b.requested_units, 0);
  const totalSpend = bookings
    .filter((b) => ['Approved', 'Active', 'Completed'].includes(b.status))
    .reduce((s, b) => s + b.total_amount, 0);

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
          <h1>Logistics &amp; Business Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
            {user?.company_name || user?.name} · Track active micro-warehouse hubs &amp; storage leases
          </p>
        </div>
        <Link to="/discover" className="btn btn-primary">
          <Search size={16} /> Find Nearby Micro-Warehouses
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">
            Active Micro-Hubs <Truck size={16} color="#0d9488" />
          </span>
          <span className="kpi-value">{activeBookings.length}</span>
          <span className="kpi-sub">approved or active leases</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">
            Active Storage Area <Box size={16} color="#2563eb" />
          </span>
          <span className="kpi-value">{activeSqft} sq.ft</span>
          <span className="kpi-sub">{activeUnits} rack units occupied</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">
            Total Bookings <CheckCircle2 size={16} color="#059669" />
          </span>
          <span className="kpi-value">{bookings.length}</span>
          <span className="kpi-sub">
            {bookings.filter((b) => b.status === 'Requested').length} awaiting owner approval
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">
            Committed Storage Spend <IndianRupee size={16} color="#d97706" />
          </span>
          <span className="kpi-value">₹{totalSpend.toLocaleString('en-IN')}</span>
          <span className="kpi-sub">across active &amp; completed leases</span>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: '1.25rem',
          alignItems: 'start'
        }}
      >
        <div className="card card-pad">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.85rem'
            }}
          >
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Recent Storage Bookings</h2>
            <Link to="/bookings" className="btn btn-outline btn-sm">
              Manage All
            </Link>
          </div>
          {bookings.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)' }}>
              No bookings yet. Search verified hubs on the map to submit your first request.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {bookings.slice(0, 5).map((b) => (
                <div
                  key={b.id}
                  style={{
                    padding: '0.85rem',
                    borderRadius: '10px',
                    border: '1px solid var(--border)',
                    background: 'var(--surface-muted)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <strong className="mono">{b.booking_code}</strong>
                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                      <BookingStatusBadge status={b.status} />
                      <PaymentStatusBadge status={b.payment_status} />
                    </div>
                  </div>
                  <div style={{ fontWeight: 700, marginTop: '0.3rem' }}>{b.warehouse_name}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    {b.warehouse_locality}, {b.warehouse_city} · {b.requested_sqft} sq.ft ({b.requested_units} units)
                  </div>
                  <div
                    className="tabular"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.82rem',
                      marginTop: '0.35rem'
                    }}
                  >
                    <span>
                      {b.start_date} → {b.end_date}
                    </span>
                    <strong>₹{b.total_amount.toLocaleString('en-IN')}</strong>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card card-pad">
          <h2 style={{ fontSize: '1.15rem', marginBottom: '0.85rem' }}>Company Profile</h2>
          <form onSubmit={handleSaveProfile} className="form-grid">
            <div className="form-group">
              <label className="form-label">Contact Person</label>
              <input
                className="input"
                required
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input
                className="input"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              />
            </div>
            <div className="form-group full">
              <label className="form-label">Company Name</label>
              <input
                className="input"
                value={profile.company_name}
                onChange={(e) => setProfile({ ...profile, company_name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Primary City</label>
              <input
                className="input"
                value={profile.city}
                onChange={(e) => setProfile({ ...profile, city: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">GSTIN</label>
              <input
                className="input"
                value={profile.gst_number}
                onChange={(e) => setProfile({ ...profile, gst_number: e.target.value })}
              />
            </div>
            <div className="form-group full">
              <label className="form-label">Logistics / Delivery Vertical</label>
              <input
                className="input"
                value={profile.business_type}
                onChange={(e) => setProfile({ ...profile, business_type: e.target.value })}
              />
            </div>
            <div className="form-group full">
              <button type="submit" className="btn btn-secondary" disabled={saving}>
                <Save size={15} /> {saving ? 'Saving...' : 'Update Company Profile'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
