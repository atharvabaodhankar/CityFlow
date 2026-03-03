import { Router } from 'express';
import { Redis } from '@upstash/redis';

const router = Router();

// --- Upstash Redis client ---
let redis = null;
try {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });
    console.log('✅ Upstash Redis connected (Parking Module)');
  }
} catch (err) {
  console.warn('⚠️  Redis init failed (Parking):', err.message);
}

// Hardcoded parking zone metadata
const PARKING_META = [
  { name: "Railway Station Parking", address: "Railway Station Parking, Solapur, Maharashtra", total: 120, occupied: 98, illegal_count: 3 },
  { name: "CBS Bus Stand Parking", address: "CBS Bus Stand Parking, Solapur, Maharashtra", total: 80, occupied: 52, illegal_count: 1 },
  { name: "Siddheshwar Temple Parking", address: "Siddheshwar Temple Parking, Solapur, Maharashtra", total: 200, occupied: 189, illegal_count: 5 },
  { name: "Market Yard Parking", address: "Market Yard Parking, Solapur, Maharashtra", total: 150, occupied: 91, illegal_count: 2 },
  { name: "Solapur Mall Parking", address: "Solapur Mall Parking, Solapur, Maharashtra", total: 300, occupied: 140, illegal_count: 0 },
];

// Fallback coordinates (approximate) in case geocoding fails
const FALLBACK_COORDS = [
  { lat: 17.6557, lng: 75.9064 },  // Railway Station
  { lat: 17.6780, lng: 75.9179 },  // CBS Bus Stand
  { lat: 17.6842, lng: 75.9238 },  // Siddheshwar Temple
  { lat: 17.6604, lng: 75.8948 },  // Market Yard
  { lat: 17.6750, lng: 75.9100 },  // Solapur Mall area
];

// Geocode a single address using Google Geocoding API
async function geocodeAddress(address, apiKey) {
  const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${apiKey}`;
  const res = await fetch(url);
  const data = await res.json();
  if (data.results && data.results.length > 0) {
    return data.results[0].geometry.location; // { lat, lng }
  }
  return null;
}

// --- API: Get Parking Locations (Geocoded + Cached) ---
router.get('/parking/locations', async (req, res) => {
  const cacheKey = 'cityflow:parking:locations';
  const start = Date.now();
  const apiKey = process.env.PLACES_API_KEY;

  try {
    // 1. Check Redis cache
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) {
        const duration = Date.now() - start;
        return res.json({
          source: 'redis',
          timeMs: duration,
          data: cached
        });
      }
    }

    // 2. Cache Miss → Geocode all addresses
    const zones = [];
    for (let i = 0; i < PARKING_META.length; i++) {
      const meta = PARKING_META[i];
      let coords = FALLBACK_COORDS[i];

      if (apiKey) {
        try {
          const geocoded = await geocodeAddress(meta.address, apiKey);
          if (geocoded) {
            coords = geocoded;
          }
        } catch (geoErr) {
          console.warn(`Geocoding failed for "${meta.name}", using fallback`, geoErr.message);
        }
      }

      zones.push({
        id: `parking-${i + 1}`,
        name: meta.name,
        lat: coords.lat,
        lng: coords.lng,
        total: meta.total,
        occupied: meta.occupied,
        illegal_count: meta.illegal_count,
      });
    }

    // 3. Cache in Redis (24hr TTL)
    if (redis) {
      await redis.set(cacheKey, zones, { ex: 86400 });
    }

    const duration = Date.now() - start;
    return res.json({
      source: 'geocoded',
      timeMs: duration,
      data: zones
    });

  } catch (err) {
    console.error('Error in /parking/locations:', err);
    res.status(500).json({ error: 'Failed to fetch parking locations' });
  }
});

export default router;
