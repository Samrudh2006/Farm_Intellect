import client from 'prom-client';

const register = new client.Registry();
client.collectDefaultMetrics({ register });

const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status'],
  registers: [register],
});

export const metricsMiddleware = (req, res, next) => {
  const end = httpRequestDuration.startTimer();
  res.on('finish', () => {
    const route = req.route?.path || req.path || 'unknown';
    end({ method: req.method, route, status: res.statusCode });
  });
  next();
};

const buildInfo = new client.Gauge({
  name: 'farm_intellect_build_info',
  help: 'Build information for Farm Intellect (value is always 1)',
  labelNames: ['service', 'environment'],
  registers: [register],
});
buildInfo.set(
  { service: 'api', environment: process.env.NODE_ENV || 'development' },
  1
);

export const metricsHandler = async (_req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
};
