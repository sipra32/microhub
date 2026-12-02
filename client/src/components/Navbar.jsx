import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Warehouse,
  MapPin,
  LayoutDashboard,
  ClipboardList,
  ShieldCheck,
  PlusCircle,
  LogOut,
  LogIn
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  const roleLabel =
    user?.role === 'store_owner'
      ? 'Store Owner'
      : user?.role === 'business'
        ? 'Logistics'
        : user?.role === 'admin'
          ? 'Admin'
          : '';

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <Warehouse size={20} />
          </span>
          <span>MicroHub</span>
        </Link>

        <nav className="nav-links" aria-label="Primary Navigation">
          <NavLink to="/discover" className="nav-link">
            <MapPin size={16} />
            Discover Spaces
          </NavLink>

          {user?.role === 'store_owner' && (
            <>
              <NavLink to="/owner/dashboard" className="nav-link">
                <LayoutDashboard size={16} />
                Owner Dashboard
              </NavLink>
              <NavLink to="/owner/listings/new" className="nav-link">
                <PlusCircle size={16} />
                List Storage
              </NavLink>
            </>
          )}

          {user?.role === 'business' && (
            <NavLink to="/business/dashboard" className="nav-link">
              <LayoutDashboard size={16} />
              Logistics Dashboard
            </NavLink>
          )}

          {user?.role === 'admin' && (
            <NavLink to="/admin" className="nav-link">
              <ShieldCheck size={16} />
              Admin Panel
            </NavLink>
          )}

          {user && (
            <NavLink to="/bookings" className="nav-link">
              <ClipboardList size={16} />
              Bookings
            </NavLink>
          )}
        </nav>

        <div className="nav-user">
          {user ? (
            <>
              <span className="role-pill">{roleLabel}</span>
              <span style={{ fontSize: '0.88rem', color: '#e2e8f0', fontWeight: 500 }}>
                {user.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-outline btn-sm"
                style={{
                  background: 'transparent',
                  color: '#e2e8f0',
                  borderColor: 'rgba(255,255,255,0.25)'
                }}
              >
                <LogOut size={14} />
                Logout
              </button>
            </>
          ) : (
            <Link to="/auth" className="btn btn-primary btn-sm">
              <LogIn size={15} />
              Login / Register
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
