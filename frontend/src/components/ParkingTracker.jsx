import React, { useState, useEffect } from 'react';

const PARKING_ZONES = [
  { id: 1, name: 'North Plaza Gate', total: 150 },
  { id: 2, name: 'South Transit Hub', total: 85 },
  { id: 3, name: 'Downtown Mall', total: 220 },
  { id: 4, name: 'East Business Dist', total: 110 },
  { id: 5, name: 'West Garden Area', total: 45 },
];

const ParkingTracker = () => {
  const [zones, setZones] = useState(
    PARKING_ZONES.map(z => ({
      ...z,
      occupied: Math.floor(Math.random() * z.total),
      illegal_count: Math.floor(Math.random() * 5),
    }))
  );

  const [lastUpdated, setLastUpdated] = useState(new Date().toLocaleTimeString());

  useEffect(() => {
    const interval = setInterval(() => {
      setZones(prev => prev.map(z => {
        // Change occupancy by -5 to +5
        const change = Math.floor(Math.random() * 11) - 5;
        const newOccupied = Math.max(0, Math.min(z.total, z.occupied + change));
        
        // Randomly change illegal count
        const illegalChange = Math.random() > 0.7 ? (Math.random() > 0.5 ? 1 : -1) : 0;
        const newIllegal = Math.max(0, z.illegal_count + illegalChange);

        return { ...z, occupied: newOccupied, illegal_count: newIllegal };
      }));
      setLastUpdated(new Date().toLocaleTimeString());
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{ 
      backgroundColor: 'rgba(13, 27, 62, 0.85)', 
      backdropFilter: 'blur(8px)',
      height: '100%', 
      width: '100%',
      padding: '24px', 
      overflowY: 'auto',
      boxSizing: 'border-box'
    }}>
      
      {/* Header */}
      <h1 style={{ color: 'white', fontSize: '28px', fontWeight: 'bold', marginBottom: '4px', fontFamily: 'Inter, sans-serif' }}>
        🅿 Live Parking Status
      </h1>
      <p style={{ color: '#94a3b8', fontSize: '13px', marginBottom: '24px', fontFamily: 'Inter, sans-serif' }}>
        Last updated: {lastUpdated}
      </p>

      {/* Cards Grid */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', 
        gap: '20px',
        width: '100%'
      }}>
        {zones.map(zone => {
          const pct = Math.round((zone.occupied / zone.total) * 100);
          const status = pct > 90 ? 'CRITICAL' : pct > 60 ? 'BUSY' : 'AVAILABLE';
          const statusColor = pct > 90 ? '#EF4444' : pct > 60 ? '#F59E0B' : '#22C55E';
          const available = zone.total - zone.occupied;

          return (
            <div key={zone.id} style={{
              backgroundColor: '#1A2F5A',
              borderRadius: '16px',
              padding: '20px',
              border: `1px solid ${statusColor}40`,
              boxShadow: `0 0 20px ${statusColor}20`,
              fontFamily: 'Inter, sans-serif',
              transition: 'all 0.3s ease'
            }}>
              
              {/* Top row: name + badge */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <span style={{ color: 'white', fontWeight: 'bold', fontSize: '18px' }}>
                  🅿 {zone.name}
                </span>
                <span style={{
                  backgroundColor: statusColor,
                  color: pct > 60 && pct <= 90 ? 'black' : 'white',
                  padding: '4px 12px',
                  borderRadius: '20px',
                  fontSize: '12px',
                  fontWeight: 'bold'
                }}>
                  {status}
                </span>
              </div>

              {/* Progress bar */}
              <div style={{ backgroundColor: '#0D1B3E', borderRadius: '8px', height: '10px', marginBottom: '12px', overflow: 'hidden' }}>
                <div style={{
                  width: `${pct}%`,
                  backgroundColor: statusColor,
                  height: '100%',
                  borderRadius: '8px',
                  transition: 'width 0.5s ease'
                }} />
              </div>

              {/* Slot counts */}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                <span style={{ color: '#94a3b8', fontSize: '14px' }}>
                  {zone.occupied}/{zone.total} Slots Taken
                </span>
                <span style={{ color: '#00B8D9', fontWeight: 'bold', fontSize: '14px' }}>
                  {available} Available
                </span>
              </div>

              {/* Illegal warning */}
              {zone.illegal_count > 0 && (
                <div style={{
                  backgroundColor: '#EF444420',
                  border: '1px solid #EF4444',
                  borderRadius: '8px',
                  padding: '8px 12px',
                  color: '#EF4444',
                  fontSize: '13px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  ⚠ {zone.illegal_count} Illegal Vehicles Detected
                </div>
              )}

            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ParkingTracker;
