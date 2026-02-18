export default function PlaceCard({ place, userLocation, onClose }) {
  // Calculate distance between two lat/lng points
  function getDistance(lat1, lng1, lat2, lng2) {
    const R = 6371; // km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  const distance =
    userLocation && place.lat && place.lng
      ? getDistance(userLocation.lat, userLocation.lng, place.lat, place.lng)
      : null;

  const formatDistance = (km) => {
    if (km < 1) return `${Math.round(km * 1000)}m away`;
    return `${km.toFixed(1)}km away`;
  };

  return (
    <div className="place-card-overlay">
      <div className="place-card glass">
        <button className="place-card-close" onClick={onClose}>
          ✕
        </button>

        <h3>{place.name}</h3>

        <div className="place-card-meta">
          {place.rating && (
            <span className="place-rating">
              ⭐ {place.rating}
              {place.ratingCount > 0 && (
                <span className="place-rating-count">
                  ({place.ratingCount})
                </span>
              )}
            </span>
          )}

          {place.openNow !== null && (
            <span className={`place-status ${place.openNow ? 'open' : 'closed'}`}>
              <span>{place.openNow ? '●' : '●'}</span>
              {place.openNow ? 'Open Now' : 'Closed'}
            </span>
          )}

          {distance !== null && (
            <span className="place-distance">📏 {formatDistance(distance)}</span>
          )}
        </div>

        {place.address && <p className="place-address">{place.address}</p>}
      </div>
    </div>
  );
}
