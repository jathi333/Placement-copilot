import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { config } from './config.js';
import { analyzeRouter } from './routes/analyze.js';

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
);

function isOriginAllowed(origin: string | undefined): boolean {
  if (!origin) return true; // curl / server-to-server / Postman
  if (origin.startsWith('chrome-extension://')) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true;
  return config.allowedOrigins.includes(origin);
}

app.use(
  cors({
    origin(origin, callback) {
      if (isOriginAllowed(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS blocked for origin: ${origin}`));
      }
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
    maxAge: 86400,
  }),
);

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: config.rateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      ok: false,
      code: 'RATE_LIMITED',
      error: 'Too many requests. Please wait a few minutes and try again.',
    },
  }),
);

app.use(express.json({ limit: '1.5mb' }));

app.get('/', (_req, res) => {
  res.json({
    service: 'Placement Copilot Backend',
    status: 'running',
    geminiConfigured: config.isGeminiConfigured(),
    endpoints: ['GET /api/health', 'POST /api/analyze', 'POST /api/compare'],
  });
});

app.use('/api', analyzeRouter);

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[server] unhandled error:', err.message);
  res.status(400).json({ ok: false, error: err.message || 'Bad request' });
});

const host = process.env.HOST ?? '127.0.0.1';
app.listen(config.port, host, () => {
  console.log(`\n🚀 Placement Copilot API running on http://${host}:${config.port}`);
  console.log(`   Model: ${config.geminiModel}`);
  console.log(
    `   Gemini API key: ${
      config.isGeminiConfigured()
        ? 'CONFIGURED ✓'
        : 'NOT SET ⚠️  (copy server/.env.example to server/.env and add GEMINI_API_KEY)'
    }\n`,
  );
});
