import { Link } from 'react-router-dom';
import { MapPin, Box, Clock, ArrowRight } from 'lucide-react';
import { AvailabilityBadge, VerificationBadge } from './StatusBadge.jsx';
import { resolveAssetUrl } from '../api/client.js';

export default function WarehouseCard({ warehouse, selected = false, onHover }) {
  const mainPhoto = resolveAssetUrl(
    warehouse.photos && warehouse.photos.length > 0
      ? warehouse.photos[0]
      : '/sample-stores/urban-rack-bay.svg'
  );

  return (
    <article
      className={`card warehouse-card ${selected ? 'selected' : ''}`}
      onMouseEnter={() => onHover && onHover(warehouse.id)}
    >
      <div className="warehouse-img-wrap">
        <img src={mainPhoto} alt={warehouse.name} loading="lazy" />
        <div className="warehouse-top-badges">
          <VerificationBadge status={warehouse.verification_status} />
          <AvailabilityBadge status={warehouse.availability_status} />
        </div>
      </div>

      <div className="warehouse-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
          <span className="badge badge-slate">{warehouse.storage_type}</span>
          {warehouse.distance_km !== null && warehouse.distance_km !== undefined && (
            <span className="badge badge-blue tabular">{warehouse.distance_km} km away</span>
          )}
        </div>

        <div>
          <h3 style={{ fontSize: '1.05rem', marginBottom: '0.2rem' }}>{warehouse.name}</h3>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              color: 'var(--text-secondary)',
              fontSize: '0.84rem'
            }}
          >
            <MapPin size={14} />
            <span>
              {warehouse.locality}, {warehouse.city} ({warehouse.pincode})
            </span>
          </div>
        </div>

        <div className="warehouse-metrics tabular">
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Available</div>
            <strong>{warehouse.available_sqft} sq.ft</strong>
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Rack Units</div>
            <strong>{warehouse.available_units} / {warehouse.total_units}</strong>
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Daily Rate</div>
            <strong style={{ color: 'var(--teal-dark)' }}>₹{warehouse.price_daily}</strong>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '0.8rem',
            color: 'var(--text-muted)'
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
            <Clock size={13} /> {warehouse.access_hours}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
            <Box size={13} /> ₹{warehouse.price_monthly.toLocaleString('en-IN')}/mo
          </span>
        </div>

        <div style={{ marginTop: 'auto', paddingTop: '0.35rem' }}>
          <Link to={`/warehouses/${warehouse.id}`} className="btn btn-primary" style={{ width: '100%' }}>
            View Specs &amp; Book <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </article>
  );
}
