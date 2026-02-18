import { useEffect } from 'react';
import { useMap } from '@vis.gl/react-google-maps';

export default function HeatmapLayer({ data, visible }) {
  const map = useMap();

  useEffect(() => {
    if (!map || !window.google) return;

    // Transform data points: Use congestion_score as weight
    const heatmapData = data.map(j => ({
      location: new window.google.maps.LatLng(j.lat, j.lng),
      weight: j.congestion_score
    }));

    const heatmap = new window.google.maps.visualization.HeatmapLayer({
      data: heatmapData,
      radius: 40,
      opacity: 0.8,
    });

    if (visible) {
      heatmap.setMap(map);
    } else {
      heatmap.setMap(null);
    }

    return () => {
      heatmap.setMap(null);
    };
  }, [map, data, visible]);

  return null;
}
