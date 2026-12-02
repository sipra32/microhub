import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

function createPinIcon(color, isSelected = false) {
  const size = isSelected ? 34 : 26;
  return L.divIcon({
    className: 'custom-map-pin',
    html: `<div style="
      width:${size}px;
      height:${size}px;
      border-radius:50% 50% 50% 0;
      background:${color};
      transform:rotate(-45deg);
      border:3px solid #ffffff;
      box-shadow:0 3px 10px rgba(15,23,42,0.35);
      display:flex;
      align-items:center;
      justify-content:center;
    "><span style="
      width:${Math.round(size * 0.34)}px;
      height:${Math.round(size * 0.34)}px;
      border-radius:50%;
      background:#ffffff;
      transform:rotate(45deg);
    "></span></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size]
  });
}

export default function WarehouseMap({
  warehouses = [],
  center = [12.9716, 77.5946],
  zoom = 11,
  radiusKm = null,
  referencePoint = null,
  selectedId = null,
  onSelectWarehouse = null,
  pickerMode = false,
  pickedLocation = null,
  onLocationPick = null,
  height = '480px'
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      scrollWheelZoom: true
    });

    const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN;
    if (mapboxToken) {
      L.tileLayer(
        `https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/{z}/{x}/{y}?access_token=${mapboxToken}`,
        {
          tileSize: 512,
          zoomOffset: -1,
          attribution: '&copy; Mapbox &copy; OpenStreetMap'
        }
      ).addTo(map);
    } else {
      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
        maxZoom: 19
      }).addTo(map);
    }

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Handle click-to-pick coordinates in pickerMode
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !pickerMode || !onLocationPick) return;

    function handleClick(e) {
      const { lat, lng } = e.latlng;
      onLocationPick(Number(lat.toFixed(5)), Number(lng.toFixed(5)));
    }

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [pickerMode, onLocationPick]);

  // Update markers, radius circle, and view
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (pickerMode && pickedLocation?.lat && pickedLocation?.lng) {
      const marker = L.marker([pickedLocation.lat, pickedLocation.lng], {
        icon: createPinIcon('#0d9488', true)
      });
      marker.bindPopup(
        `<strong>Selected Store Pin</strong><br/>${pickedLocation.lat}, ${pickedLocation.lng}`
      );
      marker.addTo(group);
      map.setView([pickedLocation.lat, pickedLocation.lng], Math.max(map.getZoom(), 13));
      return;
    }

    if (referencePoint?.lat && referencePoint?.lng) {
      L.circleMarker([referencePoint.lat, referencePoint.lng], {
        radius: 7,
        color: '#0f172a',
        fillColor: '#f59e0b',
        fillOpacity: 0.95,
        weight: 2
      })
        .bindPopup('Search Center')
        .addTo(group);

      if (radiusKm && Number(radiusKm) > 0) {
        L.circle([referencePoint.lat, referencePoint.lng], {
          radius: Number(radiusKm) * 1000,
          color: '#0d9488',
          fillColor: '#14b8a6',
          fillOpacity: 0.08,
          weight: 2,
          dashArray: '6 6'
        }).addTo(group);
      }
    }

    const bounds = [];
    warehouses.forEach((w) => {
      if (typeof w.latitude !== 'number' || typeof w.longitude !== 'number') return;
      bounds.push([w.latitude, w.longitude]);

      const isSelected = Number(selectedId) === Number(w.id);
      const pinColor = isSelected
        ? '#0f172a'
        : w.availability_status === 'available'
          ? '#0d9488'
          : w.availability_status === 'limited'
            ? '#d97706'
            : '#dc2626';

      const marker = L.marker([w.latitude, w.longitude], {
        icon: createPinIcon(pinColor, isSelected)
      });

      const distanceLine =
        w.distance_km !== null && w.distance_km !== undefined
          ? `<div style="color:#0f766e;font-weight:600;margin-top:2px;">${w.distance_km} km away</div>`
          : '';

      marker.bindPopup(
        `<div style="min-width:190px;font-family:Inter,sans-serif;">
          <div style="font-weight:700;font-size:13px;color:#0f172a;">${w.name}</div>
          <div style="font-size:12px;color:#475569;">${w.locality}, ${w.city}</div>
          ${distanceLine}
          <div style="margin-top:6px;font-size:12px;">
            <strong>${w.available_sqft}</strong> sq.ft · <strong>₹${w.price_daily}</strong>/day
          </div>
          <a href="/warehouses/${w.id}" style="display:inline-block;margin-top:6px;color:#0d9488;font-weight:600;font-size:12px;">View &amp; Book →</a>
        </div>`
      );

      marker.on('click', () => {
        if (onSelectWarehouse) onSelectWarehouse(w.id);
      });

      marker.addTo(group);
    });

    if (referencePoint?.lat && referencePoint?.lng) {
      map.setView([referencePoint.lat, referencePoint.lng], radiusKm && radiusKm <= 10 ? 12 : 11);
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 14);
    } else if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
    } else if (center) {
      map.setView(center, zoom);
    }
  }, [warehouses, referencePoint, radiusKm, selectedId, pickerMode, pickedLocation]);

  return (
    <div
      style={{
        height,
        width: '100%',
        borderRadius: '12px',
        overflow: 'hidden',
        border: '1px solid var(--border)',
        background: '#e2e8f0'
      }}
      ref={containerRef}
    />
  );
}
