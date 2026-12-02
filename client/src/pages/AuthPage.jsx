import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, Store, Truck, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const DEMO_ACCOUNTS = [
  {
    label: 'Logistics Business',
    sub: 'SwiftBasket Quick Commerce',
    email: 'logistics@microhub.in',
    pass: 'Biz@123',
    icon: Truck
  },
  {
    label: 'Store Owner',
    sub: 'Sharma Retail Hubs (BLR)',
    email: 'owner@microhub.in',
    pass: 'Owner@123',
    icon: Store
  },
  {
    label: 'Platform Admin',
    sub: 'Verification & KPIs',
    email: 'admin@microhub.in',
    pass: 'Admin@123',
    icon: ShieldCheck
  }
];

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const initialRole = searchParams.get('role') === 'store_owner' ? 'store_owner' : 'business';

  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState(initialRole);
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [businessType, setBusinessType] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, register } = useAuth();
  const navigate = useNavigate();

  function redirectAfterAuth(user) {
    if (user.role === 'store_owner') navigate('/owner/dashboard');
    else if (user.role === 'business') navigate('/business/dashboard');
    else if (user.role === 'admin') navigate('/admin');
    else navigate('/discover');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      let loggedUser;
      if (mode === 'login') {
        loggedUser = await login(email, password);
      } else {
        loggedUser = await register({
          name,
          email,
          password,
          role,
          company_name: companyName,
          phone,
          city,
          business_type: businessType,
          gst_number: gstNumber
        });
      }
      redirectAfterAuth(loggedUser);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function quickLogin(demo) {
    setError('');
    setSubmitting(true);
    try {
      const loggedUser = await login(demo.email, demo.pass);
      redirectAfterAuth(loggedUser);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container page-shell" style={{ maxWidth: '940px' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '1.5rem',
          alignItems: 'start'
        }}
      >
        <div className="card card-pad">
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem' }}>
            <button
              type="button"
              className={`btn ${mode === 'login' ? 'btn-secondary' : 'btn-outline'}`}
              style={{ flex: 1 }}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`btn ${mode === 'register' ? 'btn-secondary' : 'btn-outline'}`}
              style={{ flex: 1 }}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Create Account
            </button>
          </div>

          <h2>{mode === 'login' ? 'Welcome Back to MicroHub' : 'Register Your Account'}</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.1rem' }}>
            {mode === 'login'
              ? 'Access your Store Owner, Logistics Provider, or Admin dashboard.'
              : 'Choose whether you are offering local store storage or booking hyperlocal hubs.'}
          </p>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit} className="form-grid">
            {mode === 'register' && (
              <>
                <div className="form-group full">
                  <label className="form-label">Account Role</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                    <button
                      type="button"
                      className={`btn ${role === 'business' ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => setRole('business')}
                    >
                      <Truck size={15} /> Logistics / Business
                    </button>
                    <button
                      type="button"
                      className={`btn ${role === 'store_owner' ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => setRole('store_owner')}
                    >
                      <Store size={15} /> Local Store Owner
                    </button>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input
                    className="input"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Suresh Kulkarni"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input
                    className="input"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98450 00000"
                  />
                </div>

                <div className="form-group full">
                  <label className="form-label">
                    {role === 'store_owner' ? 'Store / Shop Name *' : 'Company / Logistics Name *'}
                  </label>
                  <input
                    className="input"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder={
                      role === 'store_owner'
                        ? 'e.g. Sri Lakshmi Supermart'
                        : 'e.g. QuickDrop Logistics Pvt Ltd'
                    }
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">City</label>
                  <select className="select" value={city} onChange={(e) => setCity(e.target.value)}>
                    <option value="Bengaluru">Bengaluru</option>
                    <option value="Mumbai">Mumbai</option>
                    <option value="Delhi NCR">Delhi NCR</option>
                    <option value="Hyderabad">Hyderabad</option>
                    <option value="Pune">Pune</option>
                    <option value="Chennai">Chennai</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    {role === 'store_owner' ? 'Store Type' : 'Delivery Vertical'}
                  </label>
                  <input
                    className="input"
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                    placeholder={
                      role === 'store_owner' ? 'Kirana / Pharmacy' : 'Quick Commerce / 3PL'
                    }
                  />
                </div>

                <div className="form-group full">
                  <label className="form-label">GSTIN (Optional)</label>
                  <input
                    className="input"
                    value={gstNumber}
                    onChange={(e) => setGstNumber(e.target.value)}
                    placeholder="e.g. 29AABCS1234F1Z5"
                  />
                </div>
              </>
            )}

            <div className="form-group full">
              <label className="form-label">Email Address *</label>
              <input
                type="email"
                className="input"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.in"
              />
            </div>

            <div className="form-group full">
              <label className="form-label">Password *</label>
              <input
                type="password"
                className="input"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
              />
            </div>

            <div className="form-group full">
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign In to Platform'
                    : 'Register & Continue'}
              </button>
            </div>
          </form>
        </div>

        <div className="card card-pad" style={{ background: '#0f172a', color: '#f8fafc' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <KeyRound size={20} color="#5eead4" />
            <h3 style={{ color: '#ffffff', margin: 0 }}>Instant Demo Role Access</h3>
          </div>
          <p style={{ color: '#cbd5e1', fontSize: '0.88rem', marginBottom: '1rem' }}>
            Evaluate the complete end-to-end workflow across all three roles in one click:
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {DEMO_ACCOUNTS.map((demo) => {
              const Icon = demo.icon;
              return (
                <div
                  key={demo.email}
                  style={{
                    padding: '0.9rem',
                    borderRadius: '10px',
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.75rem'
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        fontWeight: 700,
                        fontSize: '0.92rem'
                      }}
                    >
                      <Icon size={15} color="#5eead4" /> {demo.label}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>{demo.sub}</div>
                    <div className="mono" style={{ fontSize: '0.75rem', color: '#cbd5e1', marginTop: '0.2rem' }}>
                      {demo.email} · {demo.pass}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={submitting}
                    onClick={() => quickLogin(demo)}
                  >
                    Enter
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
