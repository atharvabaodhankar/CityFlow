import { useState, useEffect, useCallback } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import LocationLoader from './components/LocationLoader';
import CategoryBar from './components/CategoryBar';
import MapView from './components/MapView';
import PlaceCard from './components/PlaceCard';
import './App.css';

const API_BASE = 'http://localhost:3001/api';

export default function App() {
  const [userLocation, setUserLocation] = useState(null);
  const [locationError, setLocationError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [places, setPlaces] = useState([]);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [loading, setLoading] = useState(false);

  // --- Detect user location ---
  const detectLocation = useCallback(() => {
    setLocationError(null);
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      (err) => {
        const messages = {
          1: 'Location access denied. Please enable location permissions.',
          2: 'Unable to determine your location. Please try again.',
          3: 'Location request timed out. Please try again.',
        };
        setLocationError(messages[err.code] || 'Failed to detect location.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, []);

  useEffect(() => {
    detectLocation();
  }, [detectLocation]);

  // --- Fetch nearby places ---
  const fetchPlaces = useCallback(
    async (type) => {
      if (!userLocation) return;

      setLoading(true);
      setSelectedPlace(null);

      try {
        const url = `${API_BASE}/nearby?lat=${userLocation.lat}&lng=${userLocation.lng}&type=${type}`;
        const res = await fetch(url);

        if (!res.ok) {
          throw new Error(`API returned ${res.status}`);
        }

        const data = await res.json();
        setPlaces(data.places || []);
      } catch (err) {
        console.error('Failed to fetch places:', err);
        setPlaces([]);
      } finally {
        setLoading(false);
      }
    },
    [userLocation]
  );

  // --- Category selection ---
  const handleCategorySelect = (type) => {
    if (selectedCategory === type) {
      // Toggle off
      setSelectedCategory(null);
      setPlaces([]);
      setSelectedPlace(null);
      return;
    }
    setSelectedCategory(type);
    fetchPlaces(type);
  };

  // --- Loading / Error state ---
  if (!userLocation) {
    return (
      <LocationLoader error={locationError} onRetry={detectLocation} />
    );
  }

  const mapsKey = import.meta.env.VITE_GOOGLE_MAPS_KEY;

  return (
    <APIProvider apiKey={mapsKey}>
      <div className="app">
        <MapView
          center={userLocation}
          places={places}
          selectedPlace={selectedPlace}
          onSelectPlace={setSelectedPlace}
          selectedCategory={selectedCategory}
        />

        <CategoryBar
          selected={selectedCategory}
          onSelect={handleCategorySelect}
        />

        {loading && (
          <div className="loading-places glass">
            <div className="loading-spinner"></div>
            <span>Finding places nearby…</span>
          </div>
        )}

        {selectedPlace && !loading && (
          <PlaceCard
            place={selectedPlace}
            userLocation={userLocation}
            onClose={() => setSelectedPlace(null)}
          />
        )}
      </div>
    </APIProvider>
  );
}
