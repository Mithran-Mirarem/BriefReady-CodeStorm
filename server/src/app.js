import express from 'express';
import analyzeRouter from './routes/analyze.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();
const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173'
];

const configuredOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean);
const allowedOrigins = new Set(configuredOrigins.length ? configuredOrigins : DEFAULT_ALLOWED_ORIGINS);

// Basic security headers without adding another runtime dependency.
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// Narrow CORS policy: local dev origins by default; set CLIENT_ORIGIN on deployment.
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (!origin) return next();
  if (!allowedOrigins.has(origin)) {
    return res.status(403).json({ error: 'This frontend origin is not allowed.', code: 'ORIGIN_NOT_ALLOWED' });
  }
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  return next();
});

app.use(express.json({ limit: '40kb', strict: true }));

// Small in-memory request limit to discourage accidental repeated calls.
const rateWindows = new Map();
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 20;
app.use('/api', (req, res, next) => {
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const current = rateWindows.get(key);
  if (!current || now - current.startedAt >= RATE_WINDOW_MS) {
    rateWindows.set(key, { startedAt: now, count: 1 });
    return next();
  }
  current.count += 1;
  if (current.count > RATE_LIMIT) {
    return res.status(429).json({
      error: 'Too many analysis requests. Please wait a minute and try again.',
      code: 'RATE_LIMITED'
    });
  }
  return next();
});

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'briefready-api',
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    aiModel: process.env.GEMINI_MODEL || 'gemini-3.8-flash'
  });
});

app.use('/api', analyzeRouter);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
