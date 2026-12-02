import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Upload, ArrowLeft, MapPin, Save } from 'lucide-react';
import { apiRequest, resolveAssetUrl } from '../api/client.js';
import WarehouseMap from '../components/WarehouseMap.jsx';

const AMENITY_OPTIONS = [
  'CCTV',
  '24x7 Security',
  'Loading Bay',
  'Two-Wheeler Staging',
  'Power Backup',
  'Heavy-Duty Racks',
  'Cold Room 2-8C',
  'Pest Control',
  'Fire Extinguisher',
  'Pallet Jack'
];

const CITY_PRESETS = {
  Bengaluru: { state: 'Karnataka', lat: 12.9716, lng: 77.5946 },
  Mumbai: { state: 'Maharashtra', lat: 19.076, lng: 72.8777 },
  'Delhi NCR': { state: 'Delhi', lat: 28.6139, lng: 77.209 },
  Hyderabad: { state: 'Telangana', lat: 17.385, lng: 78.4867 },
  Pune: { state: 'Maharashtra', lat: 18.5204, lng: 73.8567 },
  Chennai: { state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707 }
};

export default function WarehouseFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    store_type: 'Kirana & Provisions',
    description: '',
    address: '',
    locality: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '',
    latitude: 12.9716,
    longitude: 77.5946,
    total_sqft: 450,
    available_sqft: 450,
    total_units: 20,
    available_units: 20,
    storage_type: 'Rack-Shelved',
    price_daily: 650,
    price_weekly: 4200,
    price_monthly: 16000,
    access_hours: '06:00 AM - 11:00 PM',
    availability_status: 'available',
    avg_delivery_reduction_pct: 32,
    amenities: ['CCTV', 'Power Backup', 'Heavy-Duty Racks'],
    photos: ['/sample-stores/kirana-shelving.svg']
  });

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    apiRequest(`/api/warehouses/${id}`)
      .then((res) => {
        const w = res.warehouse;
        setForm({
          name: w.name,
          store_type: w.store_type,
          description: w.description,
          address: w.address,
          locality: w.locality,
          city: w.city,
          state: w.state,
          pincode: w.pincode,
          latitude: w.latitude,
          longitude: w.longitude,
          total_sqft: w.total_sqft,
          available_sqft: w.available_sqft,
          total_units: w.total_units,
          available_units: w.available_units,
          storage_type: w.storage_type,
          price_daily: w.price_daily,
          price_weekly: w.price_weekly,
          price_monthly: w.price_monthly,
          access_hours: w.access_hours,
          availability_status: w.availability_status,
          avg_delivery_reduction_pct: w.avg_delivery_reduction_pct,
          amenities: w.amenities || [],
          photos: w.photos || []
        });
      })
      .catch((err) => setError(err.message));
  }, [id, isEdit]);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleCitySelect(nextCity) {
    const preset = CITY_PRESETS[nextCity];
    setForm((prev) => ({
      ...prev,
      city: nextCity,
      state: preset ? preset.state : prev.state,
      latitude: isEdit ? prev.latitude : preset ? preset.lat : prev.latitude,
      longitude: isEdit ? prev.longitude : preset ? preset.lng : prev.longitude
    }));
  }

  function toggleAmenity(item) {
    setForm((prev) => {
      const exists = prev.amenities.includes(item);
      return {
        ...prev,
        amenities: exists
          ? prev.amenities.filter((a) => a !== item)
          : [...prev.amenities, item]
      };
    });
  }

  async function handlePhotoUpload(e) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('photos', f));
      const res = await apiRequest('/api/warehouses/upload-photos', {
        method: 'POST',
        body: fd
      });
      setForm((prev) => ({
        ...prev,
        photos: [...prev.photos.filter((p) => !p.startsWith('/sample-stores/')), ...(res.urls || [])]
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (isEdit) {
        await apiRequest(`/api/warehouses/${id}`, {
          method: 'PUT',
          body: form
        });
      } else {
        await apiRequest('/api/warehouses', {
          method: 'POST',
          body: form
        });
      }
      navigate('/owner/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="container page-shell" style={{ maxWidth: '1040px' }}>
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/owner/dashboard" className="btn btn-outline btn-sm">
          <ArrowLeft size={15} /> Back to Owner Dashboard
        </Link>
      </div>

      <div className="card card-pad">
        <h1>{isEdit ? 'Edit Micro-Warehouse Listing' : 'Add New Micro-Warehouse Space'}</h1>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
          Define your available retail backroom, mezzanine, or cold storage specs and click the map
          to pin exact coordinates.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-group">
            <label className="form-label">Listing Name *</label>
            <input
              className="input"
              required
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="e.g. Jayanagar 4th Block Corner Store Bay"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Retail Store Type *</label>
            <select
              className="select"
              value={form.store_type}
              onChange={(e) => updateField('store_type', e.target.value)}
            >
              <option value="Kirana & Provisions">Kirana &amp; Provisions</option>
              <option value="Supermarket Backroom">Supermarket Backroom</option>
              <option value="Pharmacy & Cold Room">Pharmacy &amp; Cold Room</option>
              <option value="Electronics & Appliance Shop">Electronics &amp; Appliance Shop</option>
              <option value="Hardware & Depot">Hardware &amp; Depot</option>
              <option value="Bakery & Confectionery">Bakery &amp; Confectionery</option>
            </select>
          </div>

          <div className="form-group full">
            <label className="form-label">Space Description &amp; Access Notes *</label>
            <textarea
              className="textarea"
              rows={3}
              required
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Describe shutter width, rider parking, shelving height, and nearby demand zones..."
            />
          </div>

          <div className="form-group full">
            <label className="form-label">Street Address *</label>
            <input
              className="input"
              required
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
              placeholder="Building / Shop No., Main Road"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Locality / Neighborhood *</label>
            <input
              className="input"
              required
              value={form.locality}
              onChange={(e) => updateField('locality', e.target.value)}
              placeholder="e.g. Jayanagar"
            />
          </div>

          <div className="form-group">
            <label className="form-label">City *</label>
            <select
              className="select"
              value={form.city}
              onChange={(e) => handleCitySelect(e.target.value)}
            >
              {Object.keys(CITY_PRESETS).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">State *</label>
            <input
              className="input"
              required
              value={form.state}
              onChange={(e) => updateField('state', e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Pincode *</label>
            <input
              className="input"
              required
              value={form.pincode}
              onChange={(e) => updateField('pincode', e.target.value)}
              placeholder="560011"
            />
          </div>

          <div className="form-group full">
            <label className="form-label">
              <MapPin size={14} style={{ verticalAlign: 'middle' }} /> Click Map to Set Exact Store
              Coordinates ({form.latitude}, {form.longitude})
            </label>
            <WarehouseMap
              pickerMode
              pickedLocation={{ lat: Number(form.latitude), lng: Number(form.longitude) }}
              onLocationPick={(lat, lng) =>
                setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))
              }
              center={[Number(form.latitude), Number(form.longitude)]}
              zoom={13}
              height="280px"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Latitude</label>
            <input
              type="number"
              step="0.00001"
              className="input"
              required
              value={form.latitude}
              onChange={(e) => updateField('latitude', Number(e.target.value))}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Longitude</label>
            <input
              type="number"
              step="0.00001"
              className="input"
              required
              value={form.longitude}
              onChange={(e) => updateField('longitude', Number(e.target.value))}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Storage Classification *</label>
            <select
              className="select"
              value={form.storage_type}
              onChange={(e) => updateField('storage_type', e.target.value)}
            >
              <option value="Ambient">Ambient</option>
              <option value="Rack-Shelved">Rack-Shelved</option>
              <option value="Climate-Controlled">Climate-Controlled</option>
              <option value="Cold Storage">Cold Storage</option>
              <option value="Secure Vault">Secure Vault</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Operating / Access Hours</label>
            <input
              className="input"
              value={form.access_hours}
              onChange={(e) => updateField('access_hours', e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Total Storage Area (sq. ft) *</label>
            <input
              type="number"
              min={20}
              className="input"
              required
              value={form.total_sqft}
              onChange={(e) => updateField('total_sqft', Number(e.target.value))}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Currently Available (sq. ft) *</label>
            <input
              type="number"
              min={0}
              max={form.total_sqft}
              className="input"
              required
              value={form.available_sqft}
              onChange={(e) => updateField('available_sqft', Number(e.target.value))}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Total Rack / Pallet Units *</label>
            <input
              type="number"
              min={1}
              className="input"
              required
              value={form.total_units}
              onChange={(e) => updateField('total_units', Number(e.target.value))}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Available Units *</label>
            <input
              type="number"
              min={0}
              max={form.total_units}
              className="input"
              required
              value={form.available_units}
              onChange={(e) => updateField('available_units', Number(e.target.value))}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Daily Base Price (₹) *</label>
            <input
              type="number"
              min={50}
              className="input"
              required
              value={form.price_daily}
              onChange={(e) => updateField('price_daily', Number(e.target.value))}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Weekly Base Price (₹) *</label>
            <input
              type="number"
              min={200}
              className="input"
              required
              value={form.price_weekly}
              onChange={(e) => updateField('price_weekly', Number(e.target.value))}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Monthly Base Price (₹) *</label>
            <input
              type="number"
              min={500}
              className="input"
              required
              value={form.price_monthly}
              onChange={(e) => updateField('price_monthly', Number(e.target.value))}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Availability Status</label>
            <select
              className="select"
              value={form.availability_status}
              onChange={(e) => updateField('availability_status', e.target.value)}
            >
              <option value="available">Available</option>
              <option value="limited">Limited Space</option>
              <option value="unavailable">Unavailable</option>
            </select>
          </div>

          <div className="form-group full">
            <label className="form-label">Amenities &amp; Safety</label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {AMENITY_OPTIONS.map((item) => {
                const active = form.amenities.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    className={`btn btn-sm ${active ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => toggleAmenity(item)}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="form-group full">
            <label className="form-label">Storage Space Photos</label>
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={15} /> {uploading ? 'Uploading...' : 'Upload Photos'}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  style={{ display: 'none' }}
                  onChange={handlePhotoUpload}
                />
              </label>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                PNG, JPG, WEBP, SVG (max 5MB each)
              </span>
            </div>
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '0.6rem' }}>
              {form.photos.map((src, idx) => (
                <img
                  key={src + idx}
                  src={resolveAssetUrl(src)}
                  alt="Preview"
                  style={{
                    width: '120px',
                    height: '80px',
                    objectFit: 'cover',
                    borderRadius: '8px',
                    border: '1px solid var(--border)'
                  }}
                />
              ))}
            </div>
          </div>

          <div className="form-group full" style={{ marginTop: '0.5rem' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={16} />
              {saving
                ? 'Saving Listing...'
                : isEdit
                  ? 'Save Changes'
                  : 'Submit Listing for Verification'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
