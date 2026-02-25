export default function StatsBar({ junctions, cacheData, onClearCache }) {
  const highCount = junctions.filter(j => j.severity === 'high').length;

  return (
    <div className="navbar">
      <div className="brand">
        <span>🚦</span> CityFlow
      </div>

      <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
        <div className="badge" style={{ background: '#1A2F5A', color: '#fff', fontSize: '0.9rem', padding: '8px 12px' }}>
          Total Junctions: <b>{junctions.length}</b>
        </div>
        <div className="badge high" style={{ fontSize: '0.9rem', padding: '8px 12px' }}>
          High Congestion: <b>{highCount}</b>
        </div>
        
        {/* Cache Status Badge */}
        {cacheData && (
          <div className="badge" style={{ 
            background: cacheData.source === 'redis' ? 'rgba(0, 184, 217, 0.1)' : 'rgba(255, 255, 255, 0.1)', 
            border: '1px solid rgba(255,255,255,0.2)',
            display: 'flex', 
            alignItems: 'center', 
            gap: 6
          }}>
            {cacheData.source === 'redis' ? '⚡ Redis Hit' : '📦 Local Miss'}
            <span style={{ opacity: 0.7 }}>|</span>
            {cacheData.timeMs}ms
          </div>
        )}

        {/* Clear Cache Button */}
        <button className="btn-outline" onClick={onClearCache} style={{ fontSize: '0.75rem' }}>
          Clear Cache
        </button>
      </div>
    </div>
  );
}
