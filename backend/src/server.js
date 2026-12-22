import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { createServer } from 'http';
import crypto from 'crypto';
import { Server } from 'socket.io';
import rateLimit from 'express-rate-limit';
import { resolveAuthenticatedUser, authenticate, authorize } from './middleware/auth.js';
import * as Sentry from '@sentry/node';

import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import documentRoutes from './routes/documents.js';
import notificationRoutes from './routes/notifications.js';
import forumRoutes from './routes/forum.js';
import chatRoutes from './routes/chat.js';
import analyticsRoutes from './routes/analytics.js';
import calendarRoutes from './routes/calendar.js';
import aiRoutes from './routes/ai.js';
import voiceRoutes from './routes/voice.js';
import commandRoutes from './routes/commands.js';
import farmRoutes from './routes/farm.js';
import marketRoutes from './routes/market.js';
import pollRoutes from './routes/polls.js';
import datasetRoutes from './routes/datasets.js';
import cronRoutes from './routes/cron.js';
import { scheduleIngestionJobs } from './jobs/ingestion.js';

import { errorHandler } from './middleware/errorHandler.js';
import { metricsHandler, metricsMiddleware } from './middleware/metrics.js';
import { logger } from './utils/logger.js';
import { getDocumentStorageStatus } from './services/document-storage.js';
import { isDatabaseConfigured, databaseUrlSource } from './config/database.js';

dotenv.config();

const app = express();
app.disable('x-powered-by');
const server = createServer(app);
// FRONTEND_URL is a comma-separated list of allowed origins (the Vercel site and
// the GitHub Pages mirror). Passing the raw string to cors() matched nothing,
// because cors compares whole origins, not substrings.
const parseOrigins = (value) =>
  String(value || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);

const MIRROR_ORIGINS = ['https://samrudh2006.github.io'];
const configuredOrigins =
  process.env.NODE_ENV === 'production'
    ? Array.from(new Set([...parseOrigins(process.env.FRONTEND_URL), ...MIRROR_ORIGINS]))
    : ['http://localhost:5173'];

const io = new Server(server, {
  cors: {
    origin: configuredOrigins.length ? configuredOrigins : false,
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3001;

// Rate limiting
// Health checks are exempt. Uptime monitors, the platform's own probes and a
// person reloading the page all hit these routes, and a limiter must never be
// what answers them: a 429 on /health reads as a dead service and no monitor
// can tell the two apart.
const HEALTH_PATHS = new Set(['/health', '/api/health']);
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: 'Too many requests from this IP, please try again later.',
  skip: (req) => HEALTH_PATHS.has(req.path)
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many authentication attempts. Please try again later.'
});

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: 'Too many AI requests. Please slow down and try again shortly.'
});

const chatLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 60,
  message: 'Too many chat requests. Please wait a bit before sending more messages.'
});

const allowedOrigin = process.env.NODE_ENV === 'production'
  ? (configuredOrigins.length ? configuredOrigins : false)
  : 'http://localhost:5173';

// Middleware
if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV || 'development',
    tracesSampleRate: 0.1,
  });
  app.use(Sentry.Handlers.requestHandler());
}

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'", 'https:', 'wss:'],
        fontSrc: ["'self'", 'https:', 'data:'],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
      },
    },
  }),
);

const MAINTENANCE_MODE = process.env.MAINTENANCE_MODE === 'true';
const FORCE_HTTPS = process.env.NODE_ENV === 'production' && process.env.FORCE_HTTPS === 'true';

app.use((req, res, next) => {
  if (!MAINTENANCE_MODE) {
    next();
    return;
  }

  if (req.path === '/health') {
    next();
    return;
  }

  res.status(503).json({
    error: 'Service temporarily unavailable for maintenance',
    maintenance: true,
  });
});


if (FORCE_HTTPS) {
  app.enable('trust proxy');
  app.use((req, res, next) => {
    const forwardedProto = req.get('x-forwarded-proto');
    if (forwardedProto && forwardedProto !== 'https') {
      return res.redirect(301, `https://${req.get('host')}${req.originalUrl}`);
    }
    next();
  });
}

app.use(cors({ origin: allowedOrigin, credentials: true }));

app.use('/cron', cronRoutes);

// A missing database URL must not look like a broken deployment: answer with the
// reason, and keep the health and metrics endpoints reachable.
const DATABASE_FREE_PATHS = new Set(['/health', '/api/health', '/metrics', '/api/metrics']);
app.use((req, res, next) => {
  if (isDatabaseConfigured || DATABASE_FREE_PATHS.has(req.path)) return next();
  return res.status(503).json({
    error: 'Database is not configured',
    detail: `Set DATABASE_URL_${process.env.APP_ENV || process.env.NODE_ENV || 'production'} (or DATABASE_URL) in the deployment environment.`,
  });
});
app.use(limiter);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(metricsMiddleware);

// Static files for uploads
app.use('/uploads', express.static('uploads'));

// Routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/forum', forumRoutes);
app.use('/api/chat', chatLimiter, chatRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/ai', aiLimiter, aiRoutes);
app.use('/api/voice', aiLimiter, voiceRoutes);
app.use('/api/commands', aiLimiter, commandRoutes);
app.use('/api/farm', farmRoutes);
app.use('/api/market', marketRoutes);
app.use('/api/polls', pollRoutes);
app.use('/api/datasets', datasetRoutes);

// Health check
// The Vercel entry point mounts this app under /api, so an unprefixed /health
// is answered by the SPA rewrite there and always looks healthy. The status
// banner probes this prefixed route, which can only be the API.
app.get('/api/health', async (req, res) => {
  // documentStorage is the field that says whether uploads are durable. A booted
  // process with temp storage still loses files on the next instance.
  let storage = { mode: 'temp', reason: 'storage status unavailable' };
  try {
    storage = await getDocumentStorageStatus();
  } catch (error) {
    storage = { mode: 'temp', reason: error?.message || String(error) };
  }
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    documentStorage: storage.mode,
    ...(storage.bucket ? { documentStorageBucket: storage.bucket } : {}),
    ...(storage.reason ? { documentStorageReason: storage.reason } : {}),
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'OK', maintenance: MAINTENANCE_MODE, timestamp: new Date().toISOString() });
});

app.get('/metrics', authenticate, authorize('ADMIN'), metricsHandler);

// Scrape endpoint for Prometheus. Protected by a shared token because the
// exposed series describe traffic patterns; without METRICS_TOKEN set the
// route stays closed instead of publishing them.
app.get('/api/metrics', (req, res) => {
  const expected = process.env.METRICS_TOKEN;
  if (!expected) {
    return res.status(404).json({ error: 'Not found' });
  }
  const header = req.get('authorization') || '';
  const supplied = header.startsWith('Bearer ') ? header.slice(7) : req.get('x-metrics-token') || '';
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
  if (!ok) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  return metricsHandler(req, res);
});

// Socket.IO JWT authentication middleware
io.use((socket, next) => {
  const token = socket.handshake.auth?.token ||
    socket.handshake.headers?.authorization?.replace('Bearer ', '');
  if (!token) {
    return next(new Error('Authentication required'));
  }
  resolveAuthenticatedUser(token)
    .then((user) => {
      if (!user) {
        next(new Error('Invalid token'));
        return;
      }

      socket.userId = user.id;
      socket.userRole = user.role;
      next();
    })
    .catch(() => next(new Error('Invalid token')));
});

// Socket.IO for real-time features
io.on('connection', (socket) => {
  logger.info(`User connected: ${socket.id}`);

  // Only allow joining the room that matches the authenticated user
  socket.on('join-user-room', () => {
    socket.join(`user-${socket.userId}`);
  });

  socket.on('send-message', (data) => {
    // Sender must be the authenticated user
    if (String(data.senderId) !== String(socket.userId)) return;
    socket.to(`user-${data.recipientId}`).emit('new-message', data);
  });

  socket.on('disconnect', () => {
    logger.info(`User disconnected: ${socket.id}`);
  });
});

// Error handling
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// A serverless host invokes the exported app per request and freezes the sandbox
// afterwards, so there is nothing to listen on and no process to keep a cron
// timer alive: binding a port there only leaves a stray listener and a timer that
// never fires. Listen only where a long-lived process actually exists.
const isServerlessRuntime =
  process.env.VERCEL === '1' || Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);

if (process.env.NODE_ENV !== 'test') {
  // One line per instance naming the mode the app actually runs in, so a
  // fallback to the temp path is visible in the logs instead of surfacing as a
  // user reporting a document that will not open.
  getDocumentStorageStatus()
    .then((storage) =>
      storage.mode === 'object'
        ? logger.info(`Document storage: object (bucket "${storage.bucket}")`)
        : logger.error(`Document storage: temp - ${storage.reason || 'bucket unavailable'}`)
    )
    .catch((error) => logger.error('Document storage mode check failed:', error?.message || error));
}

if (process.env.NODE_ENV !== 'test' && !isServerlessRuntime) {
  scheduleIngestionJobs();
  server.listen(PORT, () => {
    logger.info(`Server running on port ${PORT}`);
  });
}

export { app, server, io };
