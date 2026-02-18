export default function LocationLoader({ error, onRetry }) {
  return (
    <div className="location-loader">
      <div className="loader-logo">SpotSense</div>

      {error ? (
        <div className="loader-error">
          <p>{error}</p>
          <button onClick={onRetry}>Try Again</button>
        </div>
      ) : (
        <>
          <div className="loader-ring-container">
            <div className="loader-ring"></div>
            <div className="loader-ring"></div>
            <div className="loader-ring"></div>
            <div className="loader-pin">📍</div>
          </div>
          <p className="loader-text">Detecting your location…</p>
        </>
      )}
    </div>
  );
}
