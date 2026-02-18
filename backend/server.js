import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import nearbyRouter from './routes/nearby.js';
import trafficRouter from './routes/traffic.js';
import parkingRouter from './routes/parking.js';
import emergencyRouter from './routes/emergency.js';

const app = express();
const PORT = process.env.PORT || 3001;

// CORS — allow frontend dev server
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  methods: ['GET', 'POST', 'DELETE'],
}));

app.use(express.json({ limit: '10mb' }));

// Routes
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api', nearbyRouter);  // Original SpotSense route
app.use('/api', trafficRouter); // New CityFlow traffic routes
app.use('/api', parkingRouter); // Parking geocoding routes
app.use('/api', emergencyRouter); // Emergency services (hospitals, fire, police)

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`🚀 SpotSense/CityFlow API running on http://localhost:${PORT}`);
});
