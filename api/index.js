// Vercel entry point: serves the Express app in backend/ as one serverless function.
//
// The backend reads its database URL at import time, so on a deployment where that
// is not configured the import itself throws and every /api path answered with an
// opaque FUNCTION_INVOCATION_FAILED. The app is now imported inside a try, and when
// it cannot boot the function answers /api/health with the reason instead of dying.
let app = null;
let bootError = null;

try {
  ({ app } = await import('../backend/src/server.js'));
} catch (err) {
  bootError = err && err.message ? err.message : String(err);
  console.error('[api] backend failed to boot:', bootError);
}

const send = (res, status, body) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
};

export default function handler(req, res) {
  if (app) return app(req, res);

  const path = (req.url || '').split('?')[0].replace(/\/api(\/|$)/, '/');
  if (path === '/health' || path === '/') {
    return send(res, 503, {
      status: 'degraded',
      backend: 'not running',
      reason: bootError,
      checked_at: new Date().toISOString(),
    });
  }
  return send(res, 503, { error: 'backend unavailable', reason: bootError });
}
