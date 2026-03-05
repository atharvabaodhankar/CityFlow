import { Activity, Radio, ParkingSquare, Zap, Package, X } from 'lucide-react';

export default function StatsBar({ junctions, cacheData, onClearCache, activeView, setActiveView }) {
  const highCount = junctions.filter(j => j.severity === 'high').length;

  return (
    <div className="navbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '32px' }}>
        <div className="brand">
          <span className="brand-icon"><Activity size={18} strokeWidth={2.2} /></span>
          CityFlow
        </div>

        <div style={{ display: 'flex', gap: '4px' }}>
          <button 
            className={`tab-btn ${activeView === 'traffic' ? 'active' : ''}`}
            onClick={() => setActiveView('traffic')}
          >
            <Radio size={14} strokeWidth={2} />
            Traffic Map
          </button>
          <button 
            className={`tab-btn ${activeView === 'parking' ? 'active' : ''}`}
            onClick={() => setActiveView('parking')}
          >
            <ParkingSquare size={14} strokeWidth={2} />
            Parking Tracker
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
        {activeView === 'traffic' && (
          <>
            <div style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              padding: '4px 10px',
              fontSize: '0.75rem',
              color: 'var(--text-secondary)',
              fontWeight: 500,
            }}>
              Junctions <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{junctions.length}</span>
            </div>
            {highCount > 0 && (
              <div className="badge high">
                {highCount} Critical
              </div>
            )}
          </>
        )}
        
        {cacheData && (
          <div style={{ 
            background: cacheData.source === 'redis' ? 'var(--accent-muted)' : 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)',
            padding: '4px 10px',
            fontSize: '0.7rem',
            fontWeight: 600,
            color: cacheData.source === 'redis' ? 'var(--accent)' : 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            letterSpacing: '0.03em',
            textTransform: 'uppercase',
          }}>
            {cacheData.source === 'redis' 
              ? <><Zap size={11} /> HIT</> 
              : <><Package size={11} /> MISS</>
            }
            <span style={{ opacity: 0.3, margin: '0 1px' }}>|</span>
            {cacheData.timeMs}ms
          </div>
        )}

        <button className="btn-outline" onClick={onClearCache} style={{ fontSize: '0.72rem', padding: '4px 10px' }}>
          Clear Cache
        </button>
      </div>
    </div>
  );
}
