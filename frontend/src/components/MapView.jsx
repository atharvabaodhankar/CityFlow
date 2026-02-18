import {
  Map,
  AdvancedMarker,
} from '@vis.gl/react-google-maps';

const CATEGORY_ICONS = {
  cafe: '☕',
  hospital: '🏥',
  gym: '💪',
  atm: '🏧',
  restaurant: '🍽️',
};

export default function MapView({
  center,
  places,
  selectedPlace,
  onSelectPlace,
  selectedCategory,
}) {
  return (
    <div className="map-container">
      <Map
        defaultCenter={center}
        defaultZoom={14}
        mapId="spotsense-map"
        gestureHandling="greedy"
        disableDefaultUI={false}
        zoomControl={true}
        mapTypeControl={false}
        streetViewControl={false}
        fullscreenControl={false}
      >
        {/* User location marker */}
        <AdvancedMarker position={center} zIndex={100}>
          <div className="user-marker">
            <div className="user-marker-pulse"></div>
            <div className="user-marker-dot"></div>
          </div>
        </AdvancedMarker>

        {/* Place markers */}
        {places.map((place) => (
          <AdvancedMarker
            key={place.id}
            position={{ lat: place.lat, lng: place.lng }}
            onClick={() => onSelectPlace(place)}
            zIndex={selectedPlace?.id === place.id ? 50 : 10}
          >
            <div
              className={`place-marker${selectedPlace?.id === place.id ? ' selected' : ''}`}
              data-type={selectedCategory}
            >
              <span className="place-marker-icon">
                {CATEGORY_ICONS[selectedCategory] || '📍'}
              </span>
            </div>
          </AdvancedMarker>
        ))}
      </Map>
    </div>
  );
}
