import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Search,
  Zap,
  Store,
  Truck,
  ShieldCheck,
  TrendingDown,
  ArrowRight
} from 'lucide-react';
import { apiRequest } from '../api/client.js';
import WarehouseCard from '../components/WarehouseCard.jsx';

export default function LandingPage() {
  const navigate = useNavigate();
  const [city, setCity] = useState('Bengaluru');
  const [keyword, setKeyword] = useState('');
  const [featured, setFeatured] = useState([]);
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    apiRequest('/api/warehouses?sort=capacity_desc')
      .then((data) => {
        setFeatured((data.warehouses || []).slice(0, 3));
        setTotalCount(data.total || 0);
      })
      .catch(() => {});
  }, []);

  function handleSearch(e) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (city && city !== 'All Cities') params.set('city', city);
    if (keyword.trim()) params.set('search', keyword.trim());
    navigate(`/discover?${params.toString()}`);
  }

  return (
    <div>
      <section className="hero">
        <div className="container">
          <div style={{ maxWidth: '820px' }}>
            <span
              className="badge"
              style={{
                background: 'rgba(20, 184, 166, 0.2)',
                color: '#5eead4',
                border: '1px solid rgba(94, 234, 212, 0.35)',
                marginBottom: '1rem'
              }}
            >
              <Zap size={13} /> Hyperlocal Last-Mile Micro-Storage Network
            </span>
            <h1>Turn Neighborhood Retail Backrooms into Fast Micro-Warehouses</h1>
            <p
              style={{
                fontSize: '1.08rem',
                color: '#cbd5e1',
                marginTop: '0.85rem',
                maxWidth: '680px'
              }}
            >
              Connect quick-commerce and e-commerce logistics teams with verified kirana stores,
              pharmacies, and local retail backrooms—cutting last-mile delivery times up to 40%
              without expensive warehouse leases.
            </p>

            <form onSubmit={handleSearch} className="hero-search-bar">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', paddingLeft: '0.5rem' }}>
                <Search size={18} color="#64748b" />
                <input
                  type="text"
                  className="input"
                  style={{ border: 'none', boxShadow: 'none' }}
                  placeholder="Search locality, pincode, or storage type (e.g. Koramangala, Cold)..."
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MapPin size={18} color="#0d9488" />
                <select
                  className="select"
                  style={{ border: 'none', background: '#f8fafc' }}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                >
                  <option value="All Cities">All Cities</option>
                  <option value="Bengaluru">Bengaluru</option>
                  <option value="Mumbai">Mumbai</option>
                  <option value="Delhi NCR">Delhi NCR</option>
                  <option value="Hyderabad">Hyderabad</option>
                </select>
              </div>
              <button type="submit" className="btn btn-primary">
                Find Micro-Warehouses <ArrowRight size={16} />
              </button>
            </form>

            <div
              style={{
                display: 'flex',
                gap: '2rem',
                flexWrap: 'wrap',
                marginTop: '1.85rem',
                color: '#e2e8f0',
                fontSize: '0.9rem'
              }}
            >
              <div>
                <strong style={{ fontSize: '1.25rem', color: '#5eead4' }} className="tabular">
                  {totalCount || 8}+
                </strong>{' '}
                Verified Hubs Live
              </div>
              <div>
                <strong style={{ fontSize: '1.25rem', color: '#fbbf24' }} className="tabular">
                  35%
                </strong>{' '}
                Faster Last-Mile Dispatch
              </div>
              <div>
                <strong style={{ fontSize: '1.25rem', color: '#5eead4' }} className="tabular">
                  ₹520/day
                </strong>{' '}
                Flexible Micro-Leases
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container" style={{ padding: '2.75rem 1.25rem 1.5rem' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '1rem'
          }}
        >
          <div className="card card-pad">
            <Store size={24} color="#0d9488" style={{ marginBottom: '0.6rem' }} />
            <h3 style={{ fontSize: '1.05rem' }}>Monetize Unused Store Space</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
              Kirana stores, pharmacies, and retail outlets turn idle backrooms or mezzanines into
              steady daily/monthly income.
            </p>
          </div>
          <div className="card card-pad">
            <Truck size={24} color="#d97706" style={{ marginBottom: '0.6rem' }} />
            <h3 style={{ fontSize: '1.05rem' }}>Hyperlocal Radius Search</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
              Filter verified spaces on an interactive map by pin-drop radius (1–50 km), storage
              type, sq. ft capacity, and rack units.
            </p>
          </div>
          <div className="card card-pad">
            <ShieldCheck size={24} color="#2563eb" style={{ marginBottom: '0.6rem' }} />
            <h3 style={{ fontSize: '1.05rem' }}>Structured Booking Lifecycle</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
              End-to-end workflow from Request to Owner Approval, Active storage tracking, capacity
              reservation, and Completion.
            </p>
          </div>
          <div className="card card-pad">
            <TrendingDown size={24} color="#059669" style={{ marginBottom: '0.6rem' }} />
            <h3 style={{ fontSize: '1.05rem' }}>Lower Last-Mile Cost</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
              Stage fast-moving SKUs closer to residential demand clusters to support 15-minute and
              same-day deliveries.
            </p>
          </div>
        </div>
      </section>

      <section className="container" style={{ padding: '1.5rem 1.25rem 3.5rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
            marginBottom: '1.25rem'
          }}
        >
          <div>
            <h2>Featured Verified Micro-Warehouses</h2>
            <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
              Ready for immediate hyperlocal inventory staging across major Indian metros.
            </p>
          </div>
          <Link to="/discover" className="btn btn-outline">
            Explore All on Map <ArrowRight size={15} />
          </Link>
        </div>

        <div className="warehouse-grid">
          {featured.map((w) => (
            <WarehouseCard key={w.id} warehouse={w} />
          ))}
        </div>

        <div
          className="card card-pad"
          style={{
            marginTop: '2.5rem',
            background: 'linear-gradient(120deg, #0f172a, #134e4a)',
            color: '#f8fafc',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1.25rem'
          }}
        >
          <div>
            <h3 style={{ color: '#ffffff', marginBottom: '0.35rem' }}>
              Own a local retail store or manage last-mile fleet operations?
            </h3>
            <p style={{ color: '#cbd5e1', margin: 0, fontSize: '0.92rem' }}>
              Sign up in under a minute or test every role instantly with built-in demo accounts.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Link to="/auth?mode=register&role=store_owner" className="btn btn-amber">
              List Your Store Space
            </Link>
            <Link to="/auth" className="btn btn-primary">
              Sign In / Demo Access
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
