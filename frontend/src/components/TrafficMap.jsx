import { useState, useCallback } from 'react';
import { APIProvider, Map, AdvancedMarker, InfoWindow } from '@vis.gl/react-google-maps';
import HeatmapLayer from './HeatmapLayer';
import TrafficLayer from './TrafficLayer';
import DirectionsRenderer from './DirectionsRenderer';

// Solapur Center
const CENTER = { lat: 17.6868, lng: 75.9073 };

export default function TrafficMap({ 
  junctions, 
  showHeatmap, 
  routeData 
}) {
  const [selectedJunction, setSelectedJunction] = useState(null);

  return (
    <div style={{ width: '100%', height: '100%' }}>
      <Map
        defaultCenter={CENTER}
        defaultZoom={13}
        mapId="cityflow-map" // Using same mapId or new one
        disableDefaultUI={true}
        gestureHandling="greedy"
        // Note: When using mapId (required for AdvancedMarker), map styles must be 
        // configured in the Google Cloud Console -> Map Management -> Map Styles.
        // Client-side "styles" prop is ignored/warned.
      >
        <TrafficLayer />
        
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
