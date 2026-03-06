import { Router } from 'express';
import { Redis } from '@upstash/redis';

const router = Router();

// Upstash Redis
let redis = null;
try {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });
    console.log('✅ Upstash Redis connected (Emergency Module)');
  }
} catch (err) {
  console.warn('⚠️  Redis init failed (Emergency):', err.message);
}

// Solapur center for default searches
const SOLAPUR_CENTER = { lat: 17.6868, lng: 75.9073 };

// Service types to fetch
const SERVICE_TYPES = [
  { key: 'hospital', placeType: 'hospital', label: 'Hospital' },
  { key: 'fire_station', placeType: 'fire_station', label: 'Fire Station' },
  { key: 'police', placeType: 'police', label: 'Police Station' },
];

// Fetch from Google Places API (New)
async function fetchPlaces(type, lat, lng, apiKey) {
  const url = 'https://places.googleapis.com/v1/places:searchNearby';

  const body = {
    includedTypes: [type],
    maxResultCount: 5,
    locationRestriction: {
      circle: {
        center: { latitude: lat, longitude: lng },
        radius: 8000.0, // 8 km radius
      },
    },
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': [
        'places.displayName',
        'places.formattedAddress',
        'places.location',
        'places.id',
      ].join(','),
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error(`Places API error for ${type}:`, response.status, errText);
    return [];
  }

  const data = await response.json();
  return (data.places || []).map(p => ({
    id: p.id,
    name: p.displayName?.text || 'Unknown',
    address: p.formattedAddress || '',
    lat: p.location?.latitude,
    lng: p.location?.longitude,
  }));
}

// Helper to calculate distance in km between two lat/lng points
function getDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of the earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// GET /api/emergency/services — fetch all emergency service locations
router.get('/emergency/services', async (req, res) => {
  const start = Date.now();
  const apiKey = process.env.PLACES_API_KEY;
  
  // Allow custom center via query params
  const lat = parseFloat(req.query.lat) || SOLAPUR_CENTER.lat;
  const lng = parseFloat(req.query.lng) || SOLAPUR_CENTER.lng;

  // Cache key includes lat/lng rounded to 2 decimal places (~1.1km precision)
  const latKey = lat.toFixed(2);
  const lngKey = lng.toFixed(2);
  const cacheKey = `cityflow:emergency:services:${latKey}:${lngKey}`;

  try {
    // 1. Check cache
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json({
          source: 'redis',
          timeMs: Date.now() - start,
          data: cached,
        });
      }
    }

    // 2. Fetch all service types in parallel
    if (!apiKey) {
      return res.status(500).json({ error: 'PLACES_API_KEY not configured' });
    }

    const results = {};
    const fetches = SERVICE_TYPES.map(async (svc) => {
      const places = await fetchPlaces(svc.placeType, lat, lng, apiKey);
      
      // Calculate distance and sort by nearest
      const sortedPlaces = places.map(p => ({
        ...p,
        distanceKm: getDistance(lat, lng, p.lat, p.lng),
        serviceType: svc.key,
        serviceLabel: svc.label,
      })).sort((a, b) => a.distanceKm - b.distanceKm);

      results[svc.key] = sortedPlaces;
    });

    await Promise.all(fetches);

    // 3. Cache for 24hrs
    if (redis) {
      await redis.set(cacheKey, results, { ex: 86400 });
    }

    return res.json({
      source: 'places_api',
      timeMs: Date.now() - start,
      data: results,
    });

  } catch (err) {
    console.error('Error in /emergency/services:', err);
    res.status(500).json({ error: 'Failed to fetch emergency services' });
  }
});

export default router;
