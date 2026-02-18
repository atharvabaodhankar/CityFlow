import { Router } from 'express';
import { query, validationResult } from 'express-validator';
import { Redis } from '@upstash/redis';

const router = Router();

// --- Allowed place types ---
const ALLOWED_TYPES = ['cafe', 'hospital', 'gym', 'atm', 'restaurant'];

// --- Upstash Redis client ---
let redis = null;
try {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });
    console.log('✅ Upstash Redis connected');
  } else {
    console.warn('⚠️  Redis credentials missing — caching disabled');
  }
} catch (err) {
  console.warn('⚠️  Redis init failed — caching disabled:', err.message);
}

// --- Google Places API type mapping ---
const TYPE_MAP = {
  cafe: 'cafe',
  hospital: 'hospital',
  gym: 'gym',
  atm: 'atm',
  restaurant: 'restaurant',
};

// --- Validation middleware ---
const validateNearby = [
  query('lat')
    .isFloat({ min: -90, max: 90 })
    .withMessage('lat must be a number between -90 and 90'),
  query('lng')
    .isFloat({ min: -180, max: 180 })
    .withMessage('lng must be a number between -180 and 180'),
  query('type')
    .isIn(ALLOWED_TYPES)
    .withMessage(`type must be one of: ${ALLOWED_TYPES.join(', ')}`),
];

// --- Fetch from Google Places API (New) ---
async function fetchFromPlacesAPI(lat, lng, type) {
  const apiKey = process.env.PLACES_API_KEY;
  if (!apiKey) {
    throw new Error('PLACES_API_KEY not configured');
  }

  const url = 'https://places.googleapis.com/v1/places:searchNearby';

  const body = {
    includedTypes: [TYPE_MAP[type]],
    maxResultCount: 20,
    locationRestriction: {
      circle: {
        center: { latitude: parseFloat(lat), longitude: parseFloat(lng) },
        radius: 3000.0, // 3 km radius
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
        'places.rating',
        'places.userRatingCount',
        'places.currentOpeningHours',
        'places.iconMaskBaseUri',
        'places.id',
      ].join(','),
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error('Places API error:', response.status, errText);
    throw new Error(`Places API returned ${response.status}`);
  }

  const data = await response.json();
  
  // Transform response into clean format
  const places = (data.places || []).map((place) => ({
    id: place.id,
    name: place.displayName?.text || 'Unknown',
    address: place.formattedAddress || '',
    lat: place.location?.latitude,
    lng: place.location?.longitude,
    rating: place.rating || null,
    ratingCount: place.userRatingCount || 0,
    openNow: place.currentOpeningHours?.openNow ?? null,
    icon: place.iconMaskBaseUri || null,
  }));

  return places;
}

// --- Route handler ---
router.get('/nearby', validateNearby, async (req, res) => {
  // Check validation
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Invalid parameters', details: errors.array() });
  }

  const { lat, lng, type } = req.query;

  // Round coords for cache key (2 decimal places ≈ 1.1 km precision)
  const cacheKey = `nearby:${type}:${parseFloat(lat).toFixed(2)}:${parseFloat(lng).toFixed(2)}`;

  try {
    // 1. Check Redis cache
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) {
        console.log(`📦 Cache HIT: ${cacheKey}`);
        return res.json({ places: cached, cached: true });
      }
      console.log(`🔍 Cache MISS: ${cacheKey}`);
    }

    // 2. Fetch from Google Places API
    const places = await fetchFromPlacesAPI(lat, lng, type);

    // 3. Cache the result (24 hours TTL)
    if (redis && places.length > 0) {
      await redis.set(cacheKey, places, { ex: 86400 });
      console.log(`💾 Cached ${places.length} places for ${cacheKey}`);
    }

    return res.json({ places, cached: false });
  } catch (err) {
    console.error('Error fetching nearby places:', err.message);
    return res.status(500).json({ error: 'Failed to fetch nearby places' });
  }
});

export default router;
