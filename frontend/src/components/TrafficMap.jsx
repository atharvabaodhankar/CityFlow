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
  const [viewMode, setViewMode] = useState('info');
  const [reporting, setReporting] = useState(false);

  const CCTV_URL = "https://www.youtube.com/embed/rnXIjl_Rzy4?autoplay=1&mute=1"; 

  const handleReport = async (j) => {
    setReporting(true);
    try {
      const res = await fetch(`http://localhost:3001/api/junction/${j.id}/report`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        addIncident(`Citizen Report: Congestion spike at ${j.name}`, 'info');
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

        {userLocation && (
          <AdvancedMarker
            position={{ lat: userLocation.lat, lng: userLocation.lng }}
            title="Your Location"
          >
            <div className="user-marker"></div>
          </AdvancedMarker>
        )}
        
        <HeatmapLayer data={junctions} visible={showHeatmap} />
        <DirectionsRenderer route={routeData} />

        {junctions.map(j => (
          <AdvancedMarker
            key={j.id}
            position={{ lat: j.lat, lng: j.lng }}
            onClick={() => setSelectedJunction(j)}
          >
            <div className={`junction-marker ${j.severity}`}></div>
          </AdvancedMarker>
        ))}

        {selectedJunction && (
          <InfoWindow
            position={{ lat: selectedJunction.lat, lng: selectedJunction.lng }}
            onCloseClick={() => {
              setSelectedJunction(null);
              setViewMode('info');
            }}
            headerContent={
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span style={{ color: '#1a1a1a', fontWeight: 600, fontSize: '13px' }}>{selectedJunction.name}</span>
                <div style={{ display: 'flex', gap: 3 }}>
                  <button 
                    onClick={() => setViewMode('info')}
                    style={{ 
                      fontSize: '0.68rem', 
                      padding: '2px 7px', 
                      background: viewMode === 'info' ? '#0070C0' : '#f0f0f0', 
                      color: viewMode === 'info' ? '#fff' : '#555',
                      border: 'none', 
                      borderRadius: '3px',
                      cursor: 'pointer',
                      fontWeight: 500,
                    }}
                  >Data</button>
                  <button 
                    onClick={() => setViewMode('cctv')}
                    style={{ 
                      fontSize: '0.68rem', 
                      padding: '2px 7px', 
                      background: viewMode === 'cctv' ? '#0070C0' : '#f0f0f0', 
                      color: viewMode === 'cctv' ? '#fff' : '#555',
                      border: 'none', 
                      borderRadius: '3px',
                      cursor: 'pointer',
                      fontWeight: 500,
                    }}
                  >CCTV</button>
                </div>
              </div>
            }
          >
            <div style={{ padding: '2px', width: 260, fontFamily: 'Inter, sans-serif' }}>
              {viewMode === 'info' ? (
                <div style={{ color: '#333' }}>
                  <div style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.8rem' }}>
                      Status: <span className={`badge ${selectedJunction.severity}`}>{selectedJunction.severity}</span>
                    </span>
                    <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>{selectedJunction.congestion_score}%</span>
                  </div>
                  
                  <button 
                    style={{ 
                      width: '100%', 
                      padding: '7px', 
                      fontSize: '0.75rem', 
                      background: '#DC2626', 
                      color: '#fff',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: reporting ? 'wait' : 'pointer',
                      fontWeight: 600,
                      opacity: reporting ? 0.7 : 1,
                      transition: 'opacity 180ms',
                    }}
                    onClick={() => handleReport(selectedJunction)}
                    disabled={reporting}
                  >
                    {reporting ? 'Reporting...' : 'Report High Congestion'}
                  </button>
                  <div style={{ fontSize: '0.65rem', color: '#999', marginTop: 5, textAlign: 'center' }}>
                    Citizens can report live traffic spikes
                  </div>
                </div>
              ) : (
                <div style={{ borderRadius: 4, overflow: 'hidden', height: 160, background: '#111' }}>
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
