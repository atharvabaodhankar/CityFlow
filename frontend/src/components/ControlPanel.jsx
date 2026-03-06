import { useState, useEffect, useCallback } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { Ambulance, Flame, ShieldAlert, MapPin, Clock, Route, Zap, ChevronRight, Hospital, Building2 } from 'lucide-react';

const API_BASE = 'http://localhost:3001/api';

const ICON_MAP = {
  hospital: Hospital,
  fire_station: Flame,
  police: ShieldAlert,
};

const COLOR_MAP = {
  hospital: '#0070C0',
  fire_station: '#DC2626',
  police: '#D97706',
};

export default function ControlPanel({ 
  showHeatmap, 
  setShowHeatmap, 
  onRouteSelect,
  routeStatus,
  userLocation,
  isManualMode,
  setIsManualMode,
  addIncident,
  incidents
}) {
  const routesLib = useMapsLibrary('routes');
  const [loading, setLoading] = useState(false);
  const [services, setServices] = useState(null);
  const [cacheInfo, setCacheInfo] = useState(null);
  const [activeCategory, setActiveCategory] = useState('hospital');
  const [dispatchedId, setDispatchedId] = useState(null);

  // Fetch emergency service locations
  const fetchServices = useCallback(async () => {
    try {
      const params = userLocation 
        ? `?lat=${userLocation.lat}&lng=${userLocation.lng}` 
        : '';
      const res = await fetch(`${API_BASE}/emergency/services${params}`);
      const data = await res.json();
      if (data.data) {
        setServices(data.data);
        setCacheInfo({ source: data.source, timeMs: data.timeMs });
      }
    } catch (err) {
      console.error('Failed to fetch emergency services:', err);
    }
  }, [userLocation]);

  useEffect(() => { fetchServices(); }, [fetchServices]);

  // Auto-dispatch nearest on category change
  useEffect(() => {
    if (services && services[activeCategory] && services[activeCategory].length > 0) {
      const nearest = services[activeCategory][0];
      // Only auto-dispatch if it's not already the dispatched ID to prevent infinite loops/flicker
      if (dispatchedId !== nearest.id) {
        handleDispatch(nearest);
      }
    }
  }, [activeCategory, services]);

  const handleDispatch = async (place) => {
    if (!routesLib) return;
    setLoading(true);
    setDispatchedId(place.id);
    onRouteSelect(null);

    const origin = userLocation 
      ? `${userLocation.lat}, ${userLocation.lng}` 
      : '17.6868, 75.9073';

    try {
      const ds = new routesLib.DirectionsService();
      const result = await ds.route({
        origin,
        destination: `${place.lat}, ${place.lng}`,
        travelMode: 'DRIVING',
      });

      addIncident(`Auto-Routed: ${place.name} (${place.distanceKm?.toFixed(1)}km)`, 'emergency');
      onRouteSelect(result);
    } catch (err) {
      console.error('Route failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const panelStyle = {
    position: 'absolute',
    top: 16,
    left: 16,
    width: 310,
    padding: '16px',
    zIndex: 10,
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    boxShadow: 'var(--shadow-lg)',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    fontFamily: 'var(--font-family)',
    animation: 'fade-in var(--transition-slow) ease-out',
    maxHeight: 'calc(100vh - 100px)',
    overflowY: 'auto',
  };

  const sectionTitleStyle = {
    fontSize: '0.68rem',
    fontWeight: 600,
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    marginBottom: '6px',
  };

  const categories = [
    { key: 'hospital', label: 'Hospitals', icon: Hospital },
    { key: 'fire_station', label: 'Fire', icon: Flame },
    { key: 'police', label: 'Police', icon: ShieldAlert },
  ];

  const activePlaces = services?.[activeCategory] || [];

  return (
    <div style={panelStyle}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ color: 'var(--text-primary)', fontSize: '0.95rem', fontWeight: 600, margin: 0 }}>
          Control Center
        </h3>
        {loading && <span className="loader-mini"></span>}
      </div>
      
      {/* Toggles */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
        <button 
          className={showHeatmap ? "btn-primary" : "btn-outline"}
          style={{ width: '100%', fontSize: '0.78rem' }}
          onClick={() => setShowHeatmap(!showHeatmap)}
        >
          {showHeatmap ? 'Hide Heatmap' : 'Show Heatmap'}
        </button>

        <button 
          className="btn-outline"
          style={{ 
            width: '100%', 
            fontSize: '0.78rem',
            borderColor: isManualMode ? 'var(--accent)' : undefined,
            color: isManualMode ? 'var(--accent)' : undefined,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
          }}
          onClick={() => setIsManualMode(!isManualMode)}
        >
          <MapPin size={13} />
          {isManualMode ? 'Manual Mode: ON' : 'Manual Location'}
        </button>

        {isManualMode && (
          <div style={{ 
            fontSize: '0.72rem', 
            color: 'var(--accent)', 
            textAlign: 'center',
            padding: '3px',
          }}>
            Click anywhere on the map to set position
          </div>
        )}
      </div>

      {/* Divider */}
      <div style={{ borderTop: '1px solid var(--border)' }} />

      {/* Emergency Services — Category Tabs */}
      <div>
        <div style={sectionTitleStyle}>Emergency Services</div>
        
        {/* Cache badge */}
        {cacheInfo && (
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '4px',
            fontSize: '0.62rem', 
            color: cacheInfo.source === 'redis' ? 'var(--accent)' : 'var(--text-muted)',
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            marginBottom: '8px',
          }}>
            {cacheInfo.source === 'redis' ? <><Zap size={9} /> HIT</> : <><Building2 size={9} /> API</>}
            <span style={{ opacity: 0.3 }}>|</span>
            {cacheInfo.timeMs}ms
          </div>
        )}

        {/* Category tabs */}
        <div style={{ display: 'flex', gap: '3px', marginBottom: '8px' }}>
          {categories.map(cat => {
            const Icon = cat.icon;
            const isActive = activeCategory === cat.key;
            return (
              <button
                key={cat.key}
                onClick={() => setActiveCategory(cat.key)}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                  padding: '6px 4px',
                  fontSize: '0.72rem',
                  fontWeight: isActive ? 600 : 500,
                  background: isActive ? 'var(--accent-muted)' : 'transparent',
                  color: isActive ? 'var(--accent)' : 'var(--text-muted)',
                  border: `1px solid ${isActive ? 'rgba(0,112,192,0.2)' : 'var(--border)'}`,
                  borderRadius: 'var(--radius-sm)',
                  cursor: 'pointer',
                  transition: 'all 180ms cubic-bezier(0.4, 0, 0.2, 1)',
                  fontFamily: 'var(--font-family)',
                }}
              >
                <Icon size={12} strokeWidth={2} />
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Places list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
          {!services ? (
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', padding: '12px 0' }}>
              Loading services...
            </div>
          ) : activePlaces.length === 0 ? (
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', padding: '12px 0' }}>
              No {activeCategory.replace('_', ' ')}s found nearby
            </div>
          ) : (
            activePlaces.map(place => {
              const isDispatched = dispatchedId === place.id;
              return (
                <button
                  key={place.id}
                  onClick={() => handleDispatch(place)}
                  disabled={loading}
                  style={{
                    textAlign: 'left',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 10px',
                    background: isDispatched ? 'var(--accent-muted)' : 'transparent',
                    border: `1px solid ${isDispatched ? 'rgba(0,112,192,0.2)' : 'var(--border)'}`,
                    borderRadius: 'var(--radius-sm)',
                    color: 'var(--text-secondary)',
                    cursor: loading ? 'wait' : 'pointer',
                    transition: 'all 180ms cubic-bezier(0.4, 0, 0.2, 1)',
                    fontFamily: 'var(--font-family)',
                  }}
                  onMouseEnter={e => {
                    if (!isDispatched) e.currentTarget.style.borderColor = 'var(--border-hover)';
                  }}
                  onMouseLeave={e => {
                    if (!isDispatched) e.currentTarget.style.borderColor = 'var(--border)';
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0, flex: 1 }}>
                    <span style={{ 
                      fontSize: '0.78rem', 
                      fontWeight: 500, 
                      color: 'var(--text-primary)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}>
                      {place.name}
                    </span>
                    <span style={{ 
                      fontSize: '0.65rem', 
                      color: 'var(--text-muted)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}>
                      {place.distanceKm?.toFixed(1)}km • {place.address}
                    </span>
                  </div>
                  <ChevronRight size={13} style={{ opacity: 0.35, flexShrink: 0, marginLeft: '8px' }} />
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Route Status */}
      {routeStatus && (
        <div style={{ 
          background: 'var(--bg-surface)', 
          padding: '10px 12px', 
          borderRadius: 'var(--radius-sm)', 
          fontSize: '0.8rem',
          border: '1px solid var(--border)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px', color: 'var(--text-secondary)' }}>
            <Clock size={12} />
            <span style={{ fontWeight: 500 }}>{routeStatus.routes[0].legs[0].duration.text}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
            <Route size={12} />
            <span style={{ fontWeight: 500 }}>{routeStatus.routes[0].legs[0].distance.text}</span>
          </div>
        </div>
      )}

      {/* Incident Logs */}
      <div>
        <div style={sectionTitleStyle}>Live Dispatch Logs</div>
        <div style={{ maxHeight: '140px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '3px' }}>
          {incidents.length === 0 ? (
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', padding: '10px 0' }}>
              No active incidents
            </div>
          ) : (
            incidents.map(inc => (
              <div key={inc.id} style={{ 
                fontSize: '0.7rem', 
                padding: '5px 8px', 
                background: 'var(--bg-surface)', 
                borderLeft: `2px solid ${inc.type === 'emergency' ? 'var(--status-high)' : 'var(--accent)'}`,
                borderRadius: '0 var(--radius-sm) var(--radius-sm) 0',
                color: 'var(--text-secondary)',
                lineHeight: 1.4,
              }}>
                <span style={{ color: 'var(--text-muted)', marginRight: '4px' }}>[{inc.time}]</span>
                {inc.msg}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
