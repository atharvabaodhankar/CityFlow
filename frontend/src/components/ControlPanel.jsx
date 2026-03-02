import { useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';


const EMERGENCY_ROUTES = [
  { 
    id: 'ambulance', 
    label: '🚑 Ambulance', 
    from: 'Bus Stand (CBS)', 
    to: 'Civil Hospital', 
    origin: '17.6588851, 75.9202279', // CBS Chowk 
    dest: '17.6740, 75.9085' 
  },
  { 
    id: 'fire', 
    label: '🚒 Fire Truck', 
    from: 'Market Yard', 
    to: 'Fire Station', 
    origin: '17.6840774, 75.9283589', // Market Yard
    dest: '17.6868, 75.9073' 
  },
  { 
    id: 'police', 
    label: '🚓 Police', 
    from: 'Hotgi Naka', 
    to: 'Railway Station', 
    origin: '17.5616694, 75.9869609', // Hotgi Naka (Real)
    dest: '17.6598717, 75.9265968'   // Railway Station (Real)
  },
];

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
  // We need access to DirectionsService here to fetch the route
  const routesLib = useMapsLibrary('routes');
  const [loading, setLoading] = useState(false);

  // This function handles the full flow: API Cache check -> Directions Service -> Cache Save
  const handleEmergencyClick = async (routeCfg) => {
    if (!routesLib) return;
    setLoading(true);
    onRouteSelect(null); // Clear current

    // Use userLocation if available, otherwise fallback to preset origin
    const dynamicOrigin = userLocation ? `${userLocation.lat}, ${userLocation.lng}` : routeCfg.origin;
    const isDynamic = !!userLocation;

    try {
      // 1. Check Backend Cache for this route (only if using preset origin)
      if (!isDynamic) {
        const cacheRes = await fetch(`http://localhost:3001/api/route/${routeCfg.id}`);
        const cacheData = await cacheRes.json();
        if (cacheData.found) {
          console.log("⚡ Route Cache HIT");
          // Re-fetching from DS for now to ensure rendering reliability
        }
      }
      
      // Real Service Call
      const ds = new routesLib.DirectionsService();
      const result = await ds.route({
        origin: dynamicOrigin,
        destination: routeCfg.dest,
        travelMode: 'DRIVING'
      });

      // Log the dispatch
      addIncident(`${routeCfg.label.split(' ')[1]} Dispatched: ${routeCfg.from} → ${routeCfg.to}`, 'emergency');

      // Post to backend to "simulating" caching the event/result
      await fetch(`http://localhost:3001/api/route/${routeCfg.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ routeData: result }) // Basic serialization
      });

      onRouteSelect(result);

    } catch (err) {
      console.error("Route failed", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-panel" style={{ 
      position: 'absolute', 
      top: 80, 
      left: 20, 
      width: 330, 
      padding: 15,
      zIndex: 10,
      display: 'flex',
      flexDirection: 'column',
      gap: 15
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ color: 'var(--accent-cyan)' }}>Control Center</h3>
        {loading && <span className="loader-mini"></span>}
      </div>
      
      {/* Toggles */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button 
          className="btn-cyan" 
          style={{ width: '100%', background: showHeatmap ? 'var(--accent-cyan)' : '#333' }}
          onClick={() => setShowHeatmap(!showHeatmap)}
        >
          {showHeatmap ? 'Hide Heatmap' : 'Show Heatmap'}
        </button>

        <button 
          className="btn-outline" 
          style={{ width: '100%', borderColor: isManualMode ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.2)', color: isManualMode ? 'var(--accent-cyan)' : '#fff' }}
          onClick={() => setIsManualMode(!isManualMode)}
        >
          {isManualMode ? '📍 Manual Mode: ON' : '📍 Manual Location'}
        </button>

        {isManualMode && (
          <div style={{ fontSize: '0.75rem', color: 'var(--accent-cyan)', fontStyle: 'italic', textAlign: 'center' }}>
            Click anywhere on the map to set your position
          </div>
        )}
      </div>

      {/* Emergency Section */}
      <div>
        <h4 style={{ fontSize: '0.9rem', marginBottom: 10, borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: 5 }}>
          Emergency Routes
        </h4>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {EMERGENCY_ROUTES.map(route => (
            <button 
              key={route.id}
              className="btn-outline"
              style={{ textAlign: 'left', display: 'flex', justifyContent: 'space-between', padding: '10px' }}
              onClick={() => handleEmergencyClick(route)}
              disabled={loading}
            >
              <span style={{ fontSize: '0.9rem' }}>{route.label}</span>
              <span style={{ fontSize: '0.7em', color: '#666' }}>Go ►</span>
            </button>
          ))}
        </div>
      </div>

      {/* Route Status Info */}
      {routeStatus && (
        <div style={{ background: 'rgba(0,0,0,0.3)', padding: 12, borderRadius: 4, fontSize: '0.85rem' }}>
          <div>⏱ <b>Time:</b> {routeStatus.routes[0].legs[0].duration.text}</div>
          <div>📏 <b>Dist:</b> {routeStatus.routes[0].legs[0].distance.text}</div>
          <div style={{ color: 'var(--accent-cyan)', fontSize: '0.75rem', marginTop: 5 }}>
            Route cached in Redis ⚡
          </div>
        </div>
      )}

      {/* Incident Log Component (Nested or Separate) — Let's put it here for space efficiency */}
      <div style={{ marginTop: 'auto' }}>
        <h4 style={{ fontSize: '0.9rem', marginBottom: 10, borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: 5 }}>
          Live Dispatch Logs
        </h4>
        <div style={{ maxHeight: '200px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 5 }}>
          {incidents.length === 0 ? (
            <div style={{ fontSize: '0.8rem', color: '#555', textAlign: 'center', padding: '10px' }}>No active incidents</div>
          ) : (
            incidents.map(inc => (
              <div key={inc.id} style={{ 
                fontSize: '0.75rem', 
                padding: '6px', 
                background: 'rgba(255,255,255,0.03)', 
                borderLeft: `2px solid ${inc.type === 'emergency' ? 'var(--status-high)' : 'var(--accent-cyan)'}`,
                borderRadius: '0 4px 4px 0'
              }}>
                <span style={{ color: '#888', marginRight: 5 }}>[{inc.time}]</span> {inc.msg}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
