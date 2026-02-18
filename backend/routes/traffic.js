import { Router } from 'express';
import { Redis } from '@upstash/redis';
import { junctions } from '../data/junctions.js';

const router = Router();

// --- Upstash Redis client ---
let redis = null;
try {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });
    console.log('✅ Upstash Redis connected (Traffic Module)');
  } else {
    console.warn('⚠️  Redis credentials missing for Traffic Module');
  }
} catch (err) {
  console.warn('⚠️  Redis init failed:', err.message);
}

// --- API: Get All Junctions (Redis Demo 1) ---
router.get('/junctions', async (req, res) => {
  const cacheKey = 'cityflow:junctions';
  const start = Date.now();

  try {
    // 1. Check Cache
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

    // 2. Cache Miss -> Use Hardcoded Data
    // Simulate slight delay to make Redis win obvious
    await new Promise(r => setTimeout(r, 100)); 

    // 3. Set Cache (300s TTL)
    if (redis) {
      await redis.set(cacheKey, junctions, { ex: 300 });
    }

    const duration = Date.now() - start;
    return res.json({
      source: 'local',
      timeMs: duration,
      data: junctions
    });

  } catch (err) {
    console.error('Error in /junctions:', err);
    res.status(500).json({ error: 'Failed to fetch junctions' });
  }
});

// --- API: Routes Caching (Redis Demo 2) ---
// GET cached route
router.get('/route/:routeId', async (req, res) => {
  const { routeId } = req.params;
  const cacheKey = `cityflow:route:${routeId}`;
  
  try {
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json({ found: true, data: cached });
      }
    }
    return res.json({ found: false });
  } catch (err) {
    console.error('Error fetching route route:', err);
    res.status(500).json({ error: 'Failed' });
  }
});

// POST to save route to cache
router.post('/route/:routeId', async (req, res) => {
  const { routeId } = req.params;
  const { routeData } = req.body; // Full route JSON from frontend
  const cacheKey = `cityflow:route:${routeId}`;

  try {
    if (redis && routeData) {
      await redis.set(cacheKey, routeData, { ex: 600 }); // 10 mins TTL
      return res.json({ success: true, saved: true });
    }
    return res.json({ success: false, reason: 'No Redis or No Data' });
  } catch (err) {
    console.error('Error saving route:', err);
    res.status(500).json({ error: 'Failed to save route' });
  }
});

// --- API: Report Congestion (Interaction Demo) ---
router.post('/junction/:id/report', async (req, res) => {
  const { id } = req.params;
  const cacheKey = 'cityflow:junctions';

  try {
    if (!redis) return res.status(503).json({ error: 'Redis required' });

    // 1. Get current cached junctions
    let list = await redis.get(cacheKey);
    if (!list) list = [...junctions];

    // 2. Find and update
    const idx = list.findIndex(j => j.id === id);
    if (idx !== -1) {
      list[idx].congestion_score = Math.min(100, list[idx].congestion_score + 20);
      // Update severity
      const s = list[idx].congestion_score;
      list[idx].severity = s > 80 ? 'high' : s > 50 ? 'mod' : 'low';
      
      // 3. Save back
      await redis.set(cacheKey, list, { ex: 300 });
      return res.json({ success: true, data: list[idx] });
    }
    
    res.status(404).json({ error: 'Junction not found' });
  } catch (err) {
    res.status(500).json({ error: 'Report failed' });
  }
});

// --- API: Clear Cache for Demo ---
router.delete('/cache/clear', async (req, res) => {
  try {
    if (redis) {
      // Clear junctions key
      await redis.del('cityflow:junctions');
      // Clear all route keys
      const keys = await redis.keys('cityflow:route:*');
      if (keys.length > 0) {
        await redis.del(...keys);
      }
      return res.json({ success: true, message: 'Cache cleared!' });
    }
    res.json({ success: false, message: 'Redis not active' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to clear cache' });
  }
});

export default router;
