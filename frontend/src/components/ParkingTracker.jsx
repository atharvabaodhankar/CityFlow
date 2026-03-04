import { useState, useEffect, useRef, useCallback } from 'react';
import { Map, AdvancedMarker, InfoWindow } from '@vis.gl/react-google-maps';

const API_BASE = 'http://localhost:3001/api';
const SOLAPUR_CENTER = { lat: 17.6750, lng: 75.9100 };

export default function ParkingTracker() {
  const [zones, setZones] = useState([]);
  const [cacheInfo, setCacheInfo] = useState(null);
  const [lastUpdated, setLastUpdated] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [infoWindowId, setInfoWindowId] = useState(null);
  const cardRefs = useRef({});

  // --- Fetch parking locations from backend ---
  const fetchParkingData = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/parking/locations`);
      const data = await res.json();
      if (data.data) {
        setZones(data.data);
        setCacheInfo({ source: data.source, timeMs: data.timeMs });
        setLastUpdated(new Date().toLocaleTimeString());
      }
    } catch (err) {
      console.error('Failed to load parking data', err);
    }
  }, []);

  useEffect(() => {
    fetchParkingData();
  }, [fetchParkingData]);

  // --- 10s Live Simulator ---
  useEffect(() => {
    if (zones.length === 0) return;
    const interval = setInterval(() => {
      setZones(prev => prev.map(z => {
        const change = Math.floor(Math.random() * 5) - 2; // -2 to +2
        const newOccupied = Math.max(0, Math.min(z.total, z.occupied + change));
        const illegalChange = Math.random() > 0.8 ? (Math.random() > 0.5 ? 1 : -1) : 0;
        const newIllegal = Math.max(0, z.illegal_count + illegalChange);
        return { ...z, occupied: newOccupied, illegal_count: newIllegal };
      }));
      setLastUpdated(new Date().toLocaleTimeString());
    }, 10000);
    return () => clearInterval(interval);
  }, [zones.length]);

  // --- Helpers ---
  const getStatus = (occupied, total) => {
    const pct = Math.round((occupied / total) * 100);
    if (pct > 90) return { label: 'CRITICAL', color: '#EF4444', pct };
    if (pct > 60) return { label: 'BUSY', color: '#F59E0B', pct };
    return { label: 'AVAILABLE', color: '#22C55E', pct };
  };

  const handleCardClick = (zone) => {
    setSelectedId(zone.id);
    setInfoWindowId(zone.id);
  };

  const handleMarkerClick = (zone) => {
    setSelectedId(zone.id);
    setInfoWindowId(zone.id);
    // Scroll sidebar to card
    const cardEl = cardRefs.current[zone.id];
    if (cardEl) {
      cardEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  // --- Styles ---
  const containerStyle = {
    display: 'flex',
    width: '100%',
    height: '100%',
    fontFamily: "'Inter', sans-serif",
  };

  const mapPanelStyle = {
    width: '65%',
    height: '100%',
    position: 'relative',
  };

  const sidebarStyle = {
    width: '35%',
    height: '100%',
    backgroundColor: '#0D1B3E',
    overflowY: 'auto',
    padding: '20px',
    boxSizing: 'border-box',
    borderLeft: '1px solid rgba(255,255,255,0.08)',
  };

  return (
    <div style={containerStyle}>
      {/* ===== LEFT: Map Panel ===== */}
      <div style={mapPanelStyle}>
        <Map
          defaultCenter={SOLAPUR_CENTER}
          defaultZoom={13}
          mapId="parking-map"
          disableDefaultUI={true}
          gestureHandling="greedy"
          style={{ width: '100%', height: '100%' }}
        >
          {zones.map(zone => {
            const { color } = getStatus(zone.occupied, zone.total);
            return (
              <AdvancedMarker
                key={zone.id}
                position={{ lat: zone.lat, lng: zone.lng }}
                onClick={() => handleMarkerClick(zone)}
              >
                <div style={{
                  background: color,
                  color: 'white',
                  borderRadius: '50%',
                  width: '36px',
                  height: '36px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '16px',
                  fontWeight: 'bold',
                  border: '2px solid white',
                  boxShadow: `0 2px 8px rgba(0,0,0,0.4)`,
                  cursor: 'pointer',
                  transition: 'transform 0.2s',
                  transform: selectedId === zone.id ? 'scale(1.3)' : 'scale(1)',
                }}>
                  🅿
                </div>
              </AdvancedMarker>
            );
          })}

          {/* InfoWindow for selected marker */}
          {infoWindowId && (() => {
            const zone = zones.find(z => z.id === infoWindowId);
            if (!zone) return null;
            const { label, color } = getStatus(zone.occupied, zone.total);
            const available = zone.total - zone.occupied;
            return (
              <InfoWindow
                position={{ lat: zone.lat, lng: zone.lng }}
                onCloseClick={() => { setInfoWindowId(null); setSelectedId(null); }}
                headerContent={
                  <b style={{ color: '#000', fontSize: '14px' }}>{zone.name}</b>
                }
              >
                <div style={{ padding: '4px', color: '#333', fontSize: '13px', minWidth: '180px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <span>{zone.occupied}/{zone.total} slots</span>
                    <span style={{
                      backgroundColor: color,
                      color: label === 'BUSY' ? '#000' : '#fff',
                      padding: '2px 8px',
                      borderRadius: '12px',
                      fontSize: '11px',
                      fontWeight: 'bold',
                    }}>{label}</span>
                  </div>
                  <div style={{ color: '#0891b2', fontWeight: '600' }}>
                    {available} available
                  </div>
                </div>
              </InfoWindow>
            );
          })()}
        </Map>
      </div>

      {/* ===== RIGHT: Sidebar ===== */}
      <div style={sidebarStyle}>
        {/* Sidebar Header */}
        <div style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ color: '#fff', fontSize: '22px', fontWeight: 800, margin: 0 }}>
              🅿 Live Parking
            </h2>
            {cacheInfo && (
              <span style={{
                background: cacheInfo.source === 'redis' ? 'rgba(0, 184, 217, 0.15)' : 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255,255,255,0.2)',
                padding: '3px 8px',
                borderRadius: '4px',
                fontSize: '0.7rem',
                fontWeight: 700,
                color: cacheInfo.source === 'redis' ? '#00B8D9' : '#94a3b8',
                textTransform: 'uppercase',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}>
                {cacheInfo.source === 'redis' ? '⚡ Redis Hit' : '📦 Miss'}
                <span style={{ opacity: 0.6 }}>|</span>
                {cacheInfo.timeMs}ms
              </span>
            )}
          </div>
          <p style={{ color: '#64748b', fontSize: '13px', margin: '4px 0 0 0' }}>
            Last updated: {lastUpdated}
          </p>
        </div>

        {/* Cards */}
        {zones.map(zone => {
          const { label, color, pct } = getStatus(zone.occupied, zone.total);
          const available = zone.total - zone.occupied;
          const isSelected = selectedId === zone.id;

          return (
            <div
              key={zone.id}
              ref={el => { cardRefs.current[zone.id] = el; }}
              onClick={() => handleCardClick(zone)}
              style={{
                backgroundColor: '#1A2F5A',
                borderRadius: '12px',
                padding: '16px',
                marginBottom: '12px',
                border: isSelected
                  ? '2px solid #00B8D9'
                  : `1px solid ${color}40`,
                boxShadow: isSelected
                  ? '0 0 15px rgba(0, 184, 217, 0.3)'
                  : `0 0 12px ${color}15`,
                cursor: 'pointer',
                transition: 'all 0.25s ease',
              }}
            >
              {/* Top row: name + badge */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <span style={{ color: '#fff', fontWeight: 'bold', fontSize: '16px' }}>
                  🅿 {zone.name}
                </span>
                <span style={{
                  backgroundColor: color,
                  color: label === 'BUSY' ? '#000' : '#fff',
                  padding: '3px 10px',
                  borderRadius: '20px',
                  fontSize: '11px',
                  fontWeight: 'bold',
                }}>
                  {label}
                </span>
              </div>

              {/* Progress bar */}
              <div style={{
                backgroundColor: '#0D1B3E',
                borderRadius: '8px',
                height: '8px',
                marginBottom: '10px',
                overflow: 'hidden',
              }}>
                <div style={{
                  width: `${pct}%`,
                  backgroundColor: color,
                  height: '100%',
                  borderRadius: '8px',
                  transition: 'width 0.5s ease',
                }} />
              </div>

              {/* Slot counts */}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: zone.illegal_count > 0 ? '10px' : '0' }}>
                <span style={{ color: '#94a3b8', fontSize: '13px' }}>
                  {zone.occupied}/{zone.total} Slots Taken
                </span>
                <span style={{ color: '#00B8D9', fontWeight: 'bold', fontSize: '13px' }}>
                  {available} Available
                </span>
              </div>

              {/* Illegal warning */}
              {zone.illegal_count > 0 && (
                <div style={{
                  backgroundColor: 'rgba(239, 68, 68, 0.12)',
                  border: '1px solid #EF4444',
                  borderRadius: '6px',
                  padding: '6px 10px',
                  color: '#EF4444',
                  fontSize: '12px',
                  fontWeight: 600,
                }}>
                  ⚠ {zone.illegal_count} Illegal Vehicles Detected
                </div>
              )}
            </div>
          );
        })}

        {zones.length === 0 && (
          <div style={{ color: '#64748b', textAlign: 'center', padding: '40px 0' }}>
            Loading parking zones...
          </div>
        )}
      </div>
    </div>
  );
}
