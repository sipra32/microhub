import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, LocateFixed, RotateCcw } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import WarehouseCard from '../components/WarehouseCard.jsx';
import WarehouseMap from '../components/WarehouseMap.jsx';

const CITY_CENTERS = {
  'All Cities': [20.5937, 78.9629],
  Bengaluru: [12.9716, 77.5946],
  Mumbai: [19.076, 72.8777],
  'Delhi NCR': [28.6139, 77.209],
  Hyderabad: [17.385, 78.4867]
};

export default function DiscoverPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [city, setCity] = useState(searchParams.get('city') || 'Bengaluru');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [radiusKm, setRadiusKm] = useState(25);
  const [minSqft, setMinSqft] = useState('');
  const [minUnits, setMinUnits] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [pricePlan, setPricePlan] = useState('daily');
  const [storageType, setStorageType] = useState('All');
  const [availability, setAvailability] = useState('All');
  const [sort, setSort] = useState('nearest');
  const [customCoords, setCustomCoords] = useState(null);

  const [warehouses, setWarehouses] = useState([]);
  const [referencePoint, setReferencePoint] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function fetchWarehouses(overrides = {}) {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      const activeCity = overrides.city ?? city;
      const activeSearch = overrides.search ?? search;
      const activeCoords = overrides.customCoords !== undefined ? overrides.customCoords : customCoords;

      if (activeCity && activeCity !== 'All Cities') params.set('city', activeCity);
      if (activeSearch.trim()) params.set('search', activeSearch.trim());
      if (activeCoords) {
        params.set('lat', String(activeCoords.lat));
        params.set('lng', String(activeCoords.lng));
      }
      if (radiusKm && (activeCity !== 'All Cities' || activeCoords)) {
        params.set('radiusKm', String(radiusKm));
      }
      if (minSqft) params.set('minSqft', minSqft);
      if (minUnits) params.set('minUnits', minUnits);
      if (maxPrice) {
        params.set('maxPrice', maxPrice);
        params.set('pricePlan', pricePlan);
      }
      if (storageType !== 'All') params.set('storageType', storageType);
      if (availability !== 'All') params.set('availability', availability);
      params.set('sort', sort);

      const data = await apiRequest(`/api/warehouses?${params.toString()}`);
      setWarehouses(data.warehouses || []);
      setReferencePoint(data.referencePoint || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchWarehouses();
  }, [city, radiusKm, storageType, availability, sort, pricePlan]);

  function handleCityChange(nextCity) {
    setCustomCoords(null);
    setCity(nextCity);
    const next = new URLSearchParams(searchParams);
    if (nextCity === 'All Cities') next.delete('city');
    else next.set('city', nextCity);
    setSearchParams(next);
  }

  function handleUseMyLocation() {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5))
        };
        setCustomCoords(coords);
        setCity('All Cities');
        fetchWarehouses({ city: 'All Cities', customCoords: coords });
      },
      () => {
        setError('Unable to fetch browser location. Select a city hub instead.');
      }
    );
  }

  function handleReset() {
    setCity('All Cities');
    setSearch('');
    setRadiusKm(25);
    setMinSqft('');
    setMinUnits('');
    setMaxPrice('');
    setStorageType('All');
    setAvailability('All');
    setSort('nearest');
    setCustomCoords(null);
    setSearchParams({});
    fetchWarehouses({ city: 'All Cities', search: '', customCoords: null });
  }

  return (
    <div className="container page-shell">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: '1rem',
          flexWrap: 'wrap',
          marginBottom: '1.25rem'
        }}
      >
        <div>
          <h1>Discover Hyperlocal Micro-Warehouses</h1>
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
            Search verified retail backrooms and cold pods by city, radius, storage specs, and budget.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={handleUseMyLocation}>
            <LocateFixed size={15} /> Use My GPS
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={handleReset}>
            <RotateCcw size={15} /> Reset Filters
          </button>
        </div>
      </div>

      {/* Filter Panel */}
      <form
        className="card card-pad"
        style={{ marginBottom: '1.25rem' }}
        onSubmit={(e) => {
          e.preventDefault();
          fetchWarehouses();
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
            gap: '0.85rem',
            alignItems: 'end'
          }}
        >
          <div className="form-group">
            <label className="form-label">City Hub</label>
            <select
              className="select"
              value={city}
              onChange={(e) => handleCityChange(e.target.value)}
            >
              <option value="All Cities">All Cities</option>
              <option value="Bengaluru">Bengaluru</option>
              <option value="Mumbai">Mumbai</option>
              <option value="Delhi NCR">Delhi NCR</option>
              <option value="Hyderabad">Hyderabad</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Locality / Pincode / Keyword</label>
            <input
              className="input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Koramangala, 560034..."
            />
          </div>

          <div className="form-group">
            <label className="form-label">Radius ({radiusKm} km)</label>
            <input
              type="range"
              min="2"
              max="50"
              step="1"
              value={radiusKm}
              disabled={city === 'All Cities' && !customCoords}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Storage Type</label>
            <select
              className="select"
              value={storageType}
              onChange={(e) => setStorageType(e.target.value)}
            >
              <option value="All">All Storage Types</option>
              <option value="Ambient">Ambient</option>
              <option value="Rack-Shelved">Rack-Shelved</option>
              <option value="Climate-Controlled">Climate-Controlled</option>
              <option value="Cold Storage">Cold Storage</option>
              <option value="Secure Vault">Secure Vault</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Min Capacity (sq. ft)</label>
            <input
              type="number"
              min="0"
              className="input"
              value={minSqft}
              onChange={(e) => setMinSqft(e.target.value)}
              placeholder="e.g. 200"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Min Rack Units</label>
            <input
              type="number"
              min="0"
              className="input"
              value={minUnits}
              onChange={(e) => setMinUnits(e.target.value)}
              placeholder="e.g. 5"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Max Price (₹ / {pricePlan})</label>
            <div style={{ display: 'flex', gap: '0.35rem' }}>
              <input
                type="number"
                min="0"
                className="input"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Any"
              />
              <select
                className="select"
                style={{ width: '92px' }}
                value={pricePlan}
                onChange={(e) => setPricePlan(e.target.value)}
              >
                <option value="daily">Day</option>
                <option value="weekly">Wk</option>
                <option value="monthly">Mo</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Availability</label>
            <select
              className="select"
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="available">Available Only</option>
              <option value="limited">Limited Space</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Sort Results</label>
            <select className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="nearest">Nearest Distance</option>
              <option value="price_asc">Lowest Price</option>
              <option value="price_desc">Highest Price</option>
              <option value="capacity_desc">Largest Capacity</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary">
            <Search size={15} /> Apply Filters
          </button>
        </div>
      </form>

      {error && <div className="alert alert-error">{error}</div>}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '0.9rem',
          fontSize: '0.9rem',
          color: 'var(--text-secondary)'
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
          <SlidersHorizontal size={15} />
          Showing <strong className="tabular">{warehouses.length}</strong> verified micro-warehouses
          {city !== 'All Cities' ? ` within ${radiusKm} km of ${city}` : ''}
        </span>
      </div>

      <div className="discover-layout">
        <div>
          {loading ? (
            <div className="card card-pad">Searching verified micro-warehouses...</div>
          ) : warehouses.length === 0 ? (
            <div className="card card-pad">
              <h3>No matching micro-warehouses found</h3>
              <p style={{ color: 'var(--text-secondary)' }}>
                Try expanding the search radius, switching to All Cities, or clearing capacity/price
                caps.
              </p>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleReset}>
                Show All Verified Spaces
              </button>
            </div>
          ) : (
            <div className="warehouse-grid">
              {warehouses.map((w) => (
                <WarehouseCard
                  key={w.id}
                  warehouse={w}
                  selected={selectedId === w.id}
                  onHover={setSelectedId}
                />
              ))}
            </div>
          )}
        </div>

        <div className="map-sticky">
          <div className="card card-pad">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '0.65rem'
              }}
            >
              <h3 style={{ margin: 0, fontSize: '1rem' }}>Live Hyperlocal Map</h3>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Teal = Available · Amber = Limited
              </span>
            </div>
            <WarehouseMap
              warehouses={warehouses}
              center={CITY_CENTERS[city] || CITY_CENTERS.Bengaluru}
              zoom={city === 'All Cities' ? 5 : 11}
              radiusKm={city !== 'All Cities' || customCoords ? radiusKm : null}
              referencePoint={referencePoint}
              selectedId={selectedId}
              onSelectWarehouse={setSelectedId}
              height="540px"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
