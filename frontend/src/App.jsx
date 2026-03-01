import { useState, useEffect, useCallback } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import TrafficMap from './components/TrafficMap';
import StatsBar from './components/StatsBar';
import ControlPanel from './components/ControlPanel';
import ParkingTracker from './components/ParkingTracker';

const API_BASE = 'http://localhost:3001/api';
const LIBRARIES = ['visualization', 'routes', 'places'];

export default function App() {
  const [junctions, setJunctions] = useState([]);
  const [cacheData, setCacheData] = useState(null);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [routeStatus, setRouteStatus] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [isManualMode, setIsManualMode] = useState(false);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState('traffic'); // 'traffic' or 'parking'

  // --- 0. Helpers ---
  const addIncident = (msg, type = 'info') => {
    setIncidents(prev => [{
      id: Date.now(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      msg,
      type
    }, ...prev].slice(0, 10)); // Keep last 10
  };

  // --- 1. Live Simulator ---
  useEffect(() => {
    if (junctions.length === 0) return;
    
    const interval = setInterval(() => {
      setJunctions(prev => prev.map(j => {
        const change = Math.floor(Math.random() * 7) - 3; // -3 to +3
        const newScore = Math.max(0, Math.min(100, j.congestion_score + change));
        const newSev = newScore > 80 ? 'high' : newScore > 50 ? 'mod' : 'low';
        return { ...j, congestion_score: newScore, severity: newSev };
      }));
    }, 5000);

    return () => clearInterval(interval);
  }, [junctions.length]);

  // --- 2. Track User Location ---
  useEffect(() => {
    if (!navigator.geolocation || isManualMode) return;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        if (isManualMode) return; // Fail-safe check
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude
        });
      },
      (err) => console.error("Geolocation error:", err),
      { enableHighAccuracy: true }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [isManualMode]);

  // --- 1. Load Junctions (Redis Demo) ---
  const fetchJunctions = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/junctions`);
      const data = await res.json();
      
      setJunctions(data.data || []);
      setCacheData({
        source: data.source,
        timeMs: data.timeMs
      });
    } catch (err) {
      console.error("Failed to load junctions", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJunctions();
  }, [fetchJunctions]);

  // --- 2. Clear Cache Handler ---
  const handleClearCache = async () => {
    await fetch(`${API_BASE}/cache/clear`, { method: 'DELETE' });
    // Reload to show "Miss"
    fetchJunctions();
  };

  const mapsKey = import.meta.env.VITE_GOOGLE_MAPS_KEY;

  if (loading && junctions.length === 0) {
    return <div style={{ color: '#fff', display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>Loading CityFlow...</div>;
  }

  return (
    <APIProvider apiKey={mapsKey} libraries={LIBRARIES}>
      <StatsBar 
        junctions={junctions} 
        cacheData={cacheData} 
        onClearCache={handleClearCache} 
        activeView={activeView}
        setActiveView={setActiveView}
      />

      <div className="main-content" style={{ position: 'relative', height: '100%', width: '100%' }}>
        <TrafficMap 
          junctions={junctions}
          showHeatmap={showHeatmap}
          routeData={routeStatus}
          userLocation={userLocation}
          setUserLocation={setUserLocation}
          isManualMode={isManualMode}
          addIncident={addIncident}
        />

        {activeView === 'traffic' && (
          <ControlPanel 
            showHeatmap={showHeatmap}
            setShowHeatmap={setShowHeatmap}
            onRouteSelect={setRouteStatus}
            routeStatus={routeStatus}
            userLocation={userLocation}
            isManualMode={isManualMode}
            setIsManualMode={setIsManualMode}
            addIncident={addIncident}
            incidents={incidents}
          />
        )}

        {activeView === 'parking' && (
          <div style={{ 
            position: 'absolute', 
            top: 0, 
            left: 0, 
            right: 0, 
            bottom: 0, 
            zIndex: 100, 
            pointerEvents: 'none' // Allow clicks to pass through if needed, but we'll enable it on the child
          }}>
            <div style={{ pointerEvents: 'auto', height: '100%' }}>
              <ParkingTracker />
            </div>
          </div>
        )}
      </div>
    </APIProvider>
  );
}
