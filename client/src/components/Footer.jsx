import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div
        className="container"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem'
        }}
      >
        <div>
          <strong style={{ color: '#f8fafc' }}>MicroHub Discovery Platform</strong> — Connecting
          local retail capacity with hyperlocal logistics &amp; e-commerce teams.
        </div>
        <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap' }}>
          <Link to="/discover">Search Warehouses</Link>
          <Link to="/auth">Partner Sign Up</Link>
          <Link to="/bookings">Track Bookings</Link>
        </div>
      </div>
    </footer>
  );
}
