import { useEffect, useState } from 'react';
import { useMap, useMapsLibrary } from '@vis.gl/react-google-maps';

export default function DirectionsRenderer({ route }) {
  const map = useMap();
  const routesLibrary = useMapsLibrary('routes');
  const [directionsRenderer, setDirectionsRenderer] = useState(null);

  useEffect(() => {
    if (!routesLibrary || !map) return;
    const dr = new routesLibrary.DirectionsRenderer({
      map,
      suppressMarkers: false,
      polylineOptions: {
        strokeColor: '#ff4d4f', // Red dashed line
        strokeOpacity: 0.8,
        strokeWeight: 6,
        icons: [{
          icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, scale: 3 },
          offset: '0',
          repeat: '20px',
        }],
      }
    });
    setDirectionsRenderer(dr);
    return () => dr.setMap(null);
  }, [routesLibrary, map]);

  useEffect(() => {
    if (!directionsRenderer) return;
    if (route) {
      directionsRenderer.setDirections(route);
    } else {
      directionsRenderer.setDirections({ routes: [] }); // Clear
    }
  }, [directionsRenderer, route]);

  return null;
}
