import { useState, useCallback, useEffect } from 'react';
import { APIProvider, Map, AdvancedMarker, InfoWindow } from '@vis.gl/react-google-maps';
import HeatmapLayer from './HeatmapLayer';
import TrafficLayer from './TrafficLayer';
import DirectionsRenderer from './DirectionsRenderer';

// Solapur Center
const CENTER = { lat: 17.6868, lng: 75.9073 };

export default function TrafficMap({ 
  junctions, 
  showHeatmap, 
  routeData,
  userLocation,
  setUserLocation,
  isManualMode,
  addIncident
}) {
  const [selectedJunction, setSelectedJunction] = useState(null);
  const [mapInstance, setMapInstance] = useState(null);
  const [viewMode, setViewMode] = useState('info'); // 'info' or 'cctv'
  const [reporting, setReporting] = useState(false);

  // Solapur junctions often need local CCTV simulation. 
  // We'll use a public traffic live-feed from YouTube as a proxy.
  const CCTV_URL = "https://www.youtube.com/embed/rnXIjl_Rzy4?autoplay=1&mute=1"; 

  const handleReport = async (j) => {
    setReporting(true);
    try {
      const res = await fetch(`http://localhost:3001/api/junction/${j.id}/report`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        addIncident(`Citizen Report: Congestion spike at ${j.name}`, 'info');
        // The App.jsx fetchJunctions is periodically called or we trust the simulator/local state?
        // Let's assume the user wants immediate feedback.
        // We'll trigger a re-fetch through a global state if needed, but for now, 
        // the simulator will eventually pick it up or we can manual refresh.
      }
    } catch (err) {
      console.error(err);
    } finally {
      setReporting(false);
      setSelectedJunction(null);
    }
  };

  return (
    <div style={{ width: '100%', height: '100%' }}>
      <Map
        defaultCenter={CENTER}
        defaultZoom={13}
        mapId="cityflow-map"
        disableDefaultUI={true}
        onVisualPropertiesChanged={e => setMapInstance(e.map)}
        onClick={(e) => {
          if (isManualMode && e.detail.latLng) {
            setUserLocation({
              lat: e.detail.latLng.lat,
              lng: e.detail.latLng.lng
            });
          }
        }}
      >
        <TrafficLayer />

        {/* User Marker */}
        {userLocation && (
          <AdvancedMarker
            position={{ lat: userLocation.lat, lng: userLocation.lng }}
            title="Your Location"
          >
            <div className="user-marker"></div>
          </AdvancedMarker>
        )}
        
        {/* Heatmap Toggle */}
        <HeatmapLayer data={junctions} visible={showHeatmap} />

        {/* Route Render */}
        <DirectionsRenderer route={routeData} />

        {/* Junction Markers */}
        {junctions.map(j => (
          <AdvancedMarker
            key={j.id}
            position={{ lat: j.lat, lng: j.lng }}
            onClick={() => setSelectedJunction(j)}
          >
            <div className={`junction-marker ${j.severity}`}></div>
          </AdvancedMarker>
        ))}

        {/* Info Window */}
        {selectedJunction && (
          <InfoWindow
            position={{ lat: selectedJunction.lat, lng: selectedJunction.lng }}
            onCloseClick={() => {
              setSelectedJunction(null);
              setViewMode('info');
            }}
            headerContent={
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <b style={{ color: '#000' }}>{selectedJunction.name}</b>
                <div style={{ display: 'flex', gap: 5 }}>
                  <button 
                    onClick={() => setViewMode('info')}
                    style={{ fontSize: '0.7rem', padding: '2px 5px', background: viewMode === 'info' ? '#eee' : 'white', border: '1px solid #ccc', cursor: 'pointer' }}
                  >Data</button>
                  <button 
                    onClick={() => setViewMode('cctv')}
                    style={{ fontSize: '0.7rem', padding: '2px 5px', background: viewMode === 'cctv' ? '#eee' : 'white', border: '1px solid #ccc', cursor: 'pointer' }}
                  >CCTV</button>
                </div>
              </div>
            }
          >
            <div style={{ padding: '2px', width: 280 }}>
              {viewMode === 'info' ? (
                <div style={{ color: '#333' }}>
                  <div style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Status: <span className={`badge ${selectedJunction.severity}`}>{selectedJunction.severity}</span></span>
                    <span style={{ fontWeight: 800 }}>{selectedJunction.congestion_score}% Load</span>
                  </div>
                  
                  <button 
                    className="btn-cyan" 
                    style={{ width: '100%', padding: '6px', fontSize: '0.75rem', background: '#ff4d4f', color: '#fff' }}
                    onClick={() => handleReport(selectedJunction)}
                    disabled={reporting}
                  >
                    {reporting ? 'Reporting...' : '🚨 Report High Congestion'}
                  </button>
                  <div style={{ fontSize: '0.65rem', color: '#888', marginTop: 5, textAlign: 'center' }}>
                    Citizens can report live traffic spikes here.
                  </div>
                </div>
              ) : (
                <div style={{ borderRadius: 4, overflow: 'hidden', height: 160, background: '#000' }}>
                  <iframe 
                    width="100%" 
                    height="100%" 
                    src={CCTV_URL}
                    title="Live Traffic CCTV" 
                    frameBorder="0" 
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" 
                    allowFullScreen
                  ></iframe>
                </div>
              )}
            </div>
          </InfoWindow>
        )}
      </Map>
    </div>
  );
}
