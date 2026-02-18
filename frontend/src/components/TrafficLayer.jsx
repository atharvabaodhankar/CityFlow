import { useEffect } from 'react';
import { useMap } from '@vis.gl/react-google-maps';

export default function TrafficLayer() {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    const trafficLayer = new window.google.maps.TrafficLayer();
    trafficLayer.setMap(map);
    return () => trafficLayer.setMap(null);
  }, [map]);

  return null;
}
