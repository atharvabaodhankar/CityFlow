import { useState, useEffect, useCallback } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import TrafficMap from './components/TrafficMap';
import StatsBar from './components/StatsBar';
import ControlPanel from './components/ControlPanel';

const API_BASE = 'http://localhost:3001/api';
const LIBRARIES = ['visualization', 'routes', 'places'];

export default function App() {
  const [junctions, setJunctions] = useState([]);
  const [cacheData, setCacheData] = useState(null);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [routeStatus, setRouteStatus] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [isManualMode, setIsManualMode] = useState(false);
  const [loading, setLoading] = useState(true);

  // --- 0. Track User Location ---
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
      />

      <div className="main-content">
        <TrafficMap 
          junctions={junctions}
          showHeatmap={showHeatmap}
          routeData={routeStatus}
          userLocation={userLocation}
          setUserLocation={setUserLocation}
          isManualMode={isManualMode}
        />

        <ControlPanel 
          showHeatmap={showHeatmap}
          setShowHeatmap={setShowHeatmap}
          onRouteSelect={setRouteStatus}
          routeStatus={routeStatus}
          userLocation={userLocation}
          isManualMode={isManualMode}
          setIsManualMode={setIsManualMode}
        />
      </div>
    </APIProvider>
  );
}
