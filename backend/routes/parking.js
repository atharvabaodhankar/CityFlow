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

// Exact parking zone data with precise coordinates (no geocoding needed)
const PARKING_ZONES = [
  {
    id: "p1",
    name: "Siddheshwar Mandir Parking",
    lat: 17.67078781169361,
    lng: 75.90377493972765,
    total: 200,
    occupied: 178,
    illegal_count: 5,
    zone_type: "Religious"
  },
  {
    id: "p2",
    name: "Swimming Pool Parking",
    lat: 17.672317304119826,
    lng: 75.90223335759158,
    total: 80,
    occupied: 45,
    illegal_count: 1,
    zone_type: "Public"
  },
  {
    id: "p3",
    name: "Khatal Parking Service",
    lat: 17.67575148013908,
    lng: 75.9004537425203,
    total: 60,
    occupied: 54,
    illegal_count: 4,
    zone_type: "Commercial"
  },
  {
    id: "p4",
    name: "SMC Parking",
    lat: 17.67693691376007,
    lng: 75.9004385696551,
    total: 150,
    occupied: 89,
    illegal_count: 2,
    zone_type: "Municipal"
  },
  {
    id: "p5",
    name: "Maidan Road Street Parking",
    lat: 17.668609610078217,
    lng: 75.90565284861746,
    total: 40,
    occupied: 38,
    illegal_count: 6,
    zone_type: "Roadside"
  },
  {
    id: "p6",
    name: "Park Chowk Parking",
    lat: 17.67087900854775,
    lng: 75.90106975408519,
    total: 100,
    occupied: 42,
    illegal_count: 0,
    zone_type: "Public"
  },
  {
    id: "p7",
    name: "Bhakti Parking",
    lat: 17.679750018680362,
    lng: 75.89800232861083,
    total: 75,
    occupied: 70,
    illegal_count: 3,
    zone_type: "Private"
  },
  {
    id: "p8",
    name: "Northcourt Ground Parking",
    lat: 17.67005377605374,
    lng: 75.90189976333119,
    total: 120,
    occupied: 55,
    illegal_count: 1,
    zone_type: "Ground"
  }
];

// --- API: Get Parking Locations (Cached) ---
router.get('/parking/locations', async (req, res) => {
  const cacheKey = 'cityflow:parking:locations';
  const start = Date.now();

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

    // 2. Cache Miss → Return exact coordinates (no geocoding needed)
    const zones = PARKING_ZONES;

    // 3. Cache in Redis (24hr TTL)
    if (redis) {
      await redis.set(cacheKey, zones, { ex: 86400 });
    }

    const duration = Date.now() - start;
    return res.json({
      source: 'database',
      timeMs: duration,
      data: zones
    });

  } catch (err) {
    console.error('Error in /parking/locations:', err);
    res.status(500).json({ error: 'Failed to fetch parking locations' });
  }
});

export default router;
