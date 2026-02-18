import { useState, useEffect, useRef, useCallback } from 'react';
import { Map, AdvancedMarker, InfoWindow } from '@vis.gl/react-google-maps';
import { ParkingSquare, AlertTriangle, Zap, Package } from 'lucide-react';

const API_BASE = 'http://localhost:3001/api';
const SOLAPUR_CENTER = { lat: 17.6750, lng: 75.9100 };

// Muted, civic status colors
const STATUS = {
  critical: { label: 'CRITICAL', color: '#DC2626', bg: 'rgba(220,38,38,0.08)' },
  busy:     { label: 'BUSY',     color: '#D97706', bg: 'rgba(217,119,6,0.08)' },
  available:{ label: 'AVAILABLE',color: '#16A34A', bg: 'rgba(22,163,74,0.08)' },
};

function getStatus(occupied, total) {
  const pct = Math.round((occupied / total) * 100);
  if (pct > 90) return { ...STATUS.critical, pct };
  if (pct > 60) return { ...STATUS.busy, pct };
  return { ...STATUS.available, pct };
}

export default function ParkingTracker() {
  const [zones, setZones] = useState([]);
  const [cacheInfo, setCacheInfo] = useState(null);
  const [lastUpdated, setLastUpdated] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [infoWindowId, setInfoWindowId] = useState(null);
  const cardRefs = useRef({});

  const fetchParkingData = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/parking/locations`);
      const data = await res.json();
      if (data.data) {
        setZones(data.data);
        setCacheInfo({ source: data.source, timeMs: data.timeMs });
        setLastUpdated(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      }
    } catch (err) {
      console.error('Failed to load parking data', err);
    }
  }, []);

  useEffect(() => { fetchParkingData(); }, [fetchParkingData]);

  // 10s simulator
  useEffect(() => {
    if (zones.length === 0) return;
    const interval = setInterval(() => {
      setZones(prev => prev.map(z => {
        const change = Math.floor(Math.random() * 5) - 2;
        const newOccupied = Math.max(0, Math.min(z.total, z.occupied + change));
        const illegalChange = Math.random() > 0.85 ? (Math.random() > 0.5 ? 1 : -1) : 0;
        const newIllegal = Math.max(0, z.illegal_count + illegalChange);
        return { ...z, occupied: newOccupied, illegal_count: newIllegal };
      }));
      setLastUpdated(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }, 10000);
    return () => clearInterval(interval);
  }, [zones.length]);

  const handleCardClick = (zone) => {
    setSelectedId(zone.id);
    setInfoWindowId(zone.id);
  };

  const handleMarkerClick = (zone) => {
    setSelectedId(zone.id);
    setInfoWindowId(zone.id);
    const el = cardRefs.current[zone.id];
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div style={{
      display: 'flex',
      width: '100%',
      height: '100%',
      fontFamily: "var(--font-family)",
    }}>
      {/* ===== LEFT: Map ===== */}
      <div style={{ width: '65%', height: '100%', position: 'relative' }}>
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
            const isActive = selectedId === zone.id;
            return (
              <AdvancedMarker
                key={zone.id}
                position={{ lat: zone.lat, lng: zone.lng }}
                onClick={() => handleMarkerClick(zone)}
              >
                <div style={{
                  background: color,
                  color: '#fff',
                  borderRadius: '50%',
                  width: isActive ? '40px' : '34px',
                  height: isActive ? '40px' : '34px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: `2px solid ${isActive ? '#fff' : 'rgba(255,255,255,0.7)'}`,
                  boxShadow: `0 2px 8px rgba(0,0,0,0.35)`,
                  cursor: 'pointer',
                  transition: 'all 180ms cubic-bezier(0.4, 0, 0.2, 1)',
                }}>
                  <ParkingSquare size={isActive ? 18 : 15} strokeWidth={2.2} />
                </div>
              </AdvancedMarker>
            );
          })}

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
                  <span style={{ color: '#1a1a1a', fontSize: '13px', fontWeight: 600 }}>{zone.name}</span>
                }
              >
                <div style={{ padding: '2px 0', color: '#444', fontSize: '12px', minWidth: '170px', fontFamily: 'Inter, sans-serif' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 500 }}>{zone.occupied}/{zone.total} slots</span>
                    <span style={{
                      backgroundColor: color,
                      color: '#fff',
                      padding: '1px 7px',
                      borderRadius: '3px',
                      fontSize: '10px',
                      fontWeight: 600,
                      letterSpacing: '0.03em',
                    }}>{label}</span>
                  </div>
                  <div style={{ color: '#0070C0', fontWeight: 600, fontSize: '12px' }}>
                    {available} available
                  </div>
                </div>
              </InfoWindow>
            );
          })()}
        </Map>
      </div>

      {/* ===== RIGHT: Sidebar ===== */}
      <div style={{
        width: '35%',
        height: '100%',
        backgroundColor: '#0D1B3E',
        overflowY: 'auto',
        padding: '20px',
        boxSizing: 'border-box',
        borderLeft: '1px solid rgba(255,255,255,0.06)',
      }}>
        {/* Header */}
        <div style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ color: '#E8ECF1', fontSize: '1rem', fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ParkingSquare size={18} strokeWidth={2} style={{ color: '#0070C0' }} />
              Live Parking
            </h2>
            {cacheInfo && (
              <span style={{
                background: cacheInfo.source === 'redis' ? 'rgba(0,112,192,0.12)' : 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
                padding: '2px 8px',
                borderRadius: '3px',
                fontSize: '0.65rem',
                fontWeight: 600,
                color: cacheInfo.source === 'redis' ? '#0070C0' : '#5A6A7E',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}>
                {cacheInfo.source === 'redis'
                  ? <><Zap size={9} /> HIT</>
                  : <><Package size={9} /> MISS</>
                }
                <span style={{ opacity: 0.25 }}>|</span>
                {cacheInfo.timeMs}ms
              </span>
            )}
          </div>
          <p style={{ color: '#5A6A7E', fontSize: '0.72rem', margin: '6px 0 0 0', fontWeight: 500 }}>
            Last updated {lastUpdated}
          </p>
        </div>

        {/* Cards */}
        {zones.map(zone => {
          const { label, color, bg, pct } = getStatus(zone.occupied, zone.total);
          const available = zone.total - zone.occupied;
          const isSelected = selectedId === zone.id;

          return (
            <div
              key={zone.id}
              ref={el => { cardRefs.current[zone.id] = el; }}
              onClick={() => handleCardClick(zone)}
              style={{
                backgroundColor: '#152244',
                borderRadius: '8px',
                padding: '14px',
                marginBottom: '8px',
                border: isSelected
                  ? '1px solid #0070C0'
                  : '1px solid rgba(255,255,255,0.05)',
                boxShadow: isSelected
                  ? '0 0 0 1px rgba(0,112,192,0.2)'
                  : 'none',
                cursor: 'pointer',
                transition: 'all 180ms cubic-bezier(0.4, 0, 0.2, 1)',
              }}
              onMouseEnter={e => {
                if (!isSelected) {
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }
              }}
              onMouseLeave={e => {
                if (!isSelected) {
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.05)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }
              }}
            >
              {/* Top row */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{ color: '#E8ECF1', fontWeight: 600, fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <ParkingSquare size={14} strokeWidth={2} style={{ color: '#5A6A7E' }} />
                  {zone.name}
                </span>
                <span style={{
                  backgroundColor: bg,
                  color: color,
                  padding: '2px 8px',
                  borderRadius: '3px',
                  fontSize: '0.65rem',
                  fontWeight: 600,
                  letterSpacing: '0.04em',
                }}>
                  {label}
                </span>
              </div>

              {/* Progress bar */}
              <div style={{
                backgroundColor: 'rgba(255,255,255,0.04)',
                borderRadius: '4px',
                height: '6px',
                marginBottom: '10px',
                overflow: 'hidden',
              }}>
                <div style={{
                  width: `${pct}%`,
                  backgroundColor: color,
                  height: '100%',
                  borderRadius: '4px',
                  transition: 'width 500ms cubic-bezier(0.4, 0, 0.2, 1)',
                }} />
              </div>

              {/* Slot counts */}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: zone.illegal_count > 0 ? '8px' : '0' }}>
                <span style={{ color: '#8896A8', fontSize: '0.75rem', fontWeight: 500 }}>
                  {zone.occupied}/{zone.total} occupied
                </span>
                <span style={{ color: '#0070C0', fontWeight: 600, fontSize: '0.75rem' }}>
                  {available} available
                </span>
              </div>

              {/* Illegal warning */}
              {zone.illegal_count > 0 && (
                <div style={{
                  backgroundColor: 'rgba(220, 38, 38, 0.06)',
                  borderRadius: '4px',
                  padding: '5px 8px',
                  color: '#DC2626',
                  fontSize: '0.7rem',
                  fontWeight: 500,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                }}>
                  <AlertTriangle size={12} strokeWidth={2} />
                  {zone.illegal_count} illegal vehicle{zone.illegal_count > 1 ? 's' : ''} detected
                </div>
              )}
            </div>
          );
        })}

        {zones.length === 0 && (
          <div style={{ color: '#5A6A7E', textAlign: 'center', padding: '40px 0', fontSize: '0.8rem' }}>
            Loading parking zones...
          </div>
        )}
      </div>
    </div>
  );
}
