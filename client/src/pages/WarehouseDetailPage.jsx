import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  MapPin,
  Clock,
  ShieldCheck,
  CheckCircle2,
  ArrowLeft,
  Calculator,
  Calendar
} from 'lucide-react';
import { apiRequest, resolveAssetUrl } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { AvailabilityBadge, VerificationBadge } from '../components/StatusBadge.jsx';
import WarehouseMap from '../components/WarehouseMap.jsx';

function formatDateInput(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export default function WarehouseDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [warehouse, setWarehouse] = useState(null);
  const [activePhoto, setActivePhoto] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Booking form state
  const [pricingPlan, setPricingPlan] = useState('weekly');
  const [startDate, setStartDate] = useState(formatDateInput(1));
  const [endDate, setEndDate] = useState(formatDateInput(8));
  const [requestedSqft, setRequestedSqft] = useState(150);
  const [requestedUnits, setRequestedUnits] = useState(5);
  const [goodsCategory, setGoodsCategory] = useState('Quick-Commerce FMCG & Parcels');
  const [businessNotes, setBusinessNotes] = useState('');
  const [quote, setQuote] = useState(null);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingMessage, setBookingMessage] = useState('');

  useEffect(() => {
    setLoading(true);
    apiRequest(`/api/warehouses/${id}`)
      .then((data) => {
        setWarehouse(data.warehouse);
        setRequestedSqft(Math.min(150, data.warehouse.available_sqft || 50));
        setRequestedUnits(Math.min(5, data.warehouse.available_units || 1));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!warehouse) return;
    apiRequest('/api/bookings/quote', {
      method: 'POST',
      body: {
        warehouse_id: warehouse.id,
        pricing_plan: pricingPlan,
        start_date: startDate,
        end_date: endDate,
        requested_sqft: Number(requestedSqft)
      }
    })
      .then((res) => setQuote(res.quote))
      .catch(() => setQuote(null));
  }, [warehouse, pricingPlan, startDate, endDate, requestedSqft]);

  async function handleBookingSubmit(e) {
    e.preventDefault();
    setError('');
    setBookingMessage('');
    if (!user) {
      navigate('/auth');
      return;
    }

    setBookingSubmitting(true);
    try {
      const res = await apiRequest('/api/bookings', {
        method: 'POST',
        body: {
          warehouse_id: warehouse.id,
          pricing_plan: pricingPlan,
          start_date: startDate,
          end_date: endDate,
          requested_sqft: Number(requestedSqft),
          requested_units: Number(requestedUnits),
          goods_category: goodsCategory,
          business_notes: businessNotes
        }
      });
      setBookingMessage(
        `Request ${res.booking.booking_code} submitted! Redirecting to Booking Tracker...`
      );
      setTimeout(() => navigate('/bookings'), 1200);
    } catch (err) {
      setError(err.message);
    } finally {
      setBookingSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="container page-shell">
        <div className="card card-pad">Loading micro-warehouse specifications...</div>
      </div>
    );
  }

  if (!warehouse) {
    return (
      <div className="container page-shell">
        <div className="alert alert-error">{error || 'Micro-warehouse not found.'}</div>
        <Link to="/discover" className="btn btn-outline">
          <ArrowLeft size={15} /> Back to Discovery
        </Link>
      </div>
    );
  }

  const photos = (
    warehouse.photos && warehouse.photos.length > 0
      ? warehouse.photos
      : ['/sample-stores/urban-rack-bay.svg']
  ).map(resolveAssetUrl);

  return (
    <div className="container page-shell">
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/discover" className="btn btn-outline btn-sm">
          <ArrowLeft size={15} /> Back to Search
        </Link>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: '1.5rem',
          alignItems: 'start'
        }}
      >
        {/* Left: Photos, Specs, Map */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="card" style={{ overflow: 'hidden' }}>
            <div style={{ height: '310px', background: '#0f172a' }}>
              <img
                src={photos[activePhoto]}
                alt={warehouse.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
            {photos.length > 1 && (
              <div style={{ display: 'flex', gap: '0.5rem', padding: '0.75rem', background: '#f8fafc' }}>
                {photos.map((src, idx) => (
                  <button
                    key={src + idx}
                    type="button"
                    onClick={() => setActivePhoto(idx)}
                    style={{
                      width: '84px',
                      height: '56px',
                      borderRadius: '6px',
                      overflow: 'hidden',
                      border: activePhoto === idx ? '2px solid var(--teal)' : '1px solid var(--border)',
                      padding: 0,
                      cursor: 'pointer'
                    }}
                  >
                    <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="card card-pad">
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
              <span className="badge badge-slate mono">{warehouse.store_code}</span>
              <span className="badge badge-blue">{warehouse.storage_type}</span>
              <VerificationBadge status={warehouse.verification_status} />
              <AvailabilityBadge status={warehouse.availability_status} />
            </div>

            <h1 style={{ fontSize: '1.6rem' }}>{warehouse.name}</h1>
            <p style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <MapPin size={16} color="#0d9488" />
              {warehouse.address}, {warehouse.locality}, {warehouse.city}, {warehouse.state} —{' '}
              {warehouse.pincode}
            </p>

            <p style={{ color: 'var(--text)', lineHeight: 1.65 }}>{warehouse.description}</p>

            <div className="kpi-grid" style={{ marginTop: '1rem', marginBottom: '1rem' }}>
              <div className="kpi-card">
                <span className="kpi-label">Available Area</span>
                <span className="kpi-value">{warehouse.available_sqft} sq.ft</span>
                <span className="kpi-sub">of {warehouse.total_sqft} sq.ft total</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">Available Units</span>
                <span className="kpi-value">{warehouse.available_units}</span>
                <span className="kpi-sub">of {warehouse.total_units} rack bays</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">Est. Dispatch Gain</span>
                <span className="kpi-value" style={{ color: 'var(--teal-dark)' }}>
                  -{warehouse.avg_delivery_reduction_pct}%
                </span>
                <span className="kpi-sub">last-mile delivery time</span>
              </div>
            </div>

            <h3 style={{ fontSize: '1rem', marginTop: '0.5rem' }}>Pricing Tiers (Full Hub Reference)</h3>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '0.75rem',
                marginBottom: '1.25rem'
              }}
              className="tabular"
            >
              <div className="card card-pad" style={{ background: 'var(--surface-muted)' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Daily Base</div>
                <strong style={{ fontSize: '1.15rem' }}>₹{warehouse.price_daily}</strong>
              </div>
              <div className="card card-pad" style={{ background: 'var(--surface-muted)' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Weekly Base</div>
                <strong style={{ fontSize: '1.15rem' }}>₹{warehouse.price_weekly}</strong>
              </div>
              <div className="card card-pad" style={{ background: 'var(--surface-muted)' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Monthly Base</div>
                <strong style={{ fontSize: '1.15rem' }}>₹{warehouse.price_monthly}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', marginBottom: '1rem', fontSize: '0.9rem' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <Clock size={16} color="#0d9488" /> <strong>Access Hours:</strong> {warehouse.access_hours}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <ShieldCheck size={16} color="#0d9488" /> <strong>Store Partner:</strong>{' '}
                {warehouse.owner_company || warehouse.owner_name}
              </span>
            </div>

            <h3 style={{ fontSize: '1rem' }}>Amenities &amp; Safety Features</h3>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
              {(warehouse.amenities || []).map((item) => (
                <span key={item} className="badge badge-slate">
                  <CheckCircle2 size={13} color="#059669" /> {item}
                </span>
              ))}
            </div>

            <h3 style={{ fontSize: '1rem' }}>Exact Geolocation ({warehouse.latitude}, {warehouse.longitude})</h3>
            <WarehouseMap
              warehouses={[warehouse]}
              center={[warehouse.latitude, warehouse.longitude]}
              zoom={14}
              height="260px"
            />
          </div>
        </div>

        {/* Right: Booking Request Form */}
        <div className="card card-pad map-sticky">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <Calendar size={20} color="#0d9488" />
            <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Request Micro-Storage Booking</h2>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '1rem' }}>
            Proportional pricing scales automatically based on requested sq. ft and duration.
          </p>

          {error && <div className="alert alert-error">{error}</div>}
          {bookingMessage && <div className="alert alert-success">{bookingMessage}</div>}

          {warehouse.availability_status === 'unavailable' || warehouse.available_sqft <= 0 ? (
            <div className="alert alert-warn">
              This hub is currently at 100% capacity. Check nearby listings on the discovery map.
            </div>
          ) : (
            <form onSubmit={handleBookingSubmit} className="form-grid">
              <div className="form-group full">
                <label className="form-label">Pricing Plan</label>
                <select
                  className="select"
                  value={pricingPlan}
                  onChange={(e) => setPricingPlan(e.target.value)}
                >
                  <option value="daily">Daily Plan (₹{warehouse.price_daily}/day base)</option>
                  <option value="weekly">Weekly Plan (₹{warehouse.price_weekly}/week base)</option>
                  <option value="monthly">Monthly Plan (₹{warehouse.price_monthly}/month base)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input
                  type="date"
                  className="input"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">End Date</label>
                <input
                  type="date"
                  className="input"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  Space Needed (sq. ft, max {warehouse.available_sqft})
                </label>
                <input
                  type="number"
                  className="input"
                  min={10}
                  max={warehouse.available_sqft}
                  required
                  value={requestedSqft}
                  onChange={(e) => setRequestedSqft(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  Rack / Pallet Units (max {warehouse.available_units})
                </label>
                <input
                  type="number"
                  className="input"
                  min={1}
                  max={warehouse.available_units}
                  required
                  value={requestedUnits}
                  onChange={(e) => setRequestedUnits(e.target.value)}
                />
              </div>

              <div className="form-group full">
                <label className="form-label">Inventory / Goods Category</label>
                <input
                  className="input"
                  required
                  value={goodsCategory}
                  onChange={(e) => setGoodsCategory(e.target.value)}
                  placeholder="e.g. Packaged Groceries, Pharma Kits, D2C Parcels"
                />
              </div>

              <div className="form-group full">
                <label className="form-label">Dispatch &amp; Handover Notes</label>
                <textarea
                  className="textarea"
                  rows={2}
                  value={businessNotes}
                  onChange={(e) => setBusinessNotes(e.target.value)}
                  placeholder="Preferred drop-off window, rider pickup cadence, etc."
                />
              </div>

              {quote && (
                <div
                  className="form-group full"
                  style={{
                    background: 'var(--surface-muted)',
                    padding: '0.9rem',
                    borderRadius: '10px',
                    border: '1px solid var(--border)'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      fontWeight: 700,
                      marginBottom: '0.4rem'
                    }}
                  >
                    <Calculator size={16} color="#0d9488" /> Instant Estimate
                  </div>
                  <div
                    className="tabular"
                    style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}
                  >
                    <span>Duration:</span>
                    <strong>{quote.durationDays} days</strong>
                  </div>
                  <div
                    className="tabular"
                    style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}
                  >
                    <span>Allocated Share (min 25% floor):</span>
                    <strong>{quote.utilizationSharePct}% of hub</strong>
                  </div>
                  <div
                    className="tabular"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '1.1rem',
                      marginTop: '0.4rem',
                      paddingTop: '0.4rem',
                      borderTop: '1px solid var(--border-strong)'
                    }}
                  >
                    <span>Estimated Total:</span>
                    <strong style={{ color: 'var(--teal-dark)' }}>
                      ₹{quote.totalAmount.toLocaleString('en-IN')}
                    </strong>
                  </div>
                </div>
              )}

              <div className="form-group full">
                {user && user.role !== 'business' && user.role !== 'admin' ? (
                  <div className="alert alert-warn" style={{ marginBottom: 0 }}>
                    Logged in as <strong>{user.role}</strong>. Sign in with a{' '}
                    <strong>Logistics / Business</strong> account to submit booking requests.
                  </div>
                ) : (
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={bookingSubmitting}
                    style={{ width: '100%' }}
                  >
                    {!user
                      ? 'Sign In as Logistics Partner to Book'
                      : bookingSubmitting
                        ? 'Submitting Request...'
                        : 'Send Storage Booking Request'}
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
