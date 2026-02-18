import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import nearbyRouter from './routes/nearby.js';

const app = express();
const PORT = process.env.PORT || 3001;

// CORS — allow frontend dev server
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  methods: ['GET'],
}));

app.use(express.json());

// Routes
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api', nearbyRouter);

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`🚀 SpotSense API running on http://localhost:${PORT}`);
});
