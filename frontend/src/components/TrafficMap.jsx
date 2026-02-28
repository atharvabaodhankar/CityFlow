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
  isManualMode
}) {
  const [selectedJunction, setSelectedJunction] = useState(null);
  const [mapInstance, setMapInstance] = useState(null);

  // Center map on user once when location is found
  useEffect(() => {
    if (mapInstance && userLocation) {
      mapInstance.panTo({ lat: userLocation.lat, lng: userLocation.lng });
    }
  }, [mapInstance, userLocation]);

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
            onCloseClick={() => setSelectedJunction(null)}
            headerContent={<b style={{color: 'black'}}>{selectedJunction.name}</b>}
          >
            <div style={{ color: '#333', padding: '5px' }}>
              <div style={{marginBottom: 4}}>
                Status: <span className={`badge ${selectedJunction.severity}`}>{selectedJunction.severity}</span>
              </div>
              <div>Current Load: {selectedJunction.congestion_score}%</div>
            </div>
          </InfoWindow>
        )}
      </Map>
    </div>
  );
}
