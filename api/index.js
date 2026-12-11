// Vercel entry point: serves the Express app in backend/ as one serverless function.
//
// Two things this file has to get right. It must load under either module system:
// the repo is "type": "module" today, but a top-level await here made the file
// unloadable as CommonJS, so the import is done inside the handler instead. And it
// must never let a boot failure escape as an opaque FUNCTION_INVOCATION_FAILED:
// when the app cannot start, /api/health answers with the reason.
let bootPromise = null;

const boot = () => {
  if (!bootPromise) {
    bootPromise = import('../backend/src/server.js')
      .then((mod) => ({ app: mod.app, error: null }))
      .catch((err) => {
        const error = err && err.message ? err.message : String(err);
        console.error('[api] backend failed to boot:', error);
        return { app: null, error };
      });
  }
  return bootPromise;
};

const send = (res, status, body) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
};

export default async function handler(req, res) {
  const { app, error } = await boot();
  if (app) return app(req, res);

  const path = (req.url || '').split('?')[0].replace(/\/api(\/|$)/, '/');
  if (path === '/health' || path === '/') {
    return send(res, 503, {
      status: 'degraded',
      backend: 'not running',
      reason: error,
      checked_at: new Date().toISOString(),
    });
  }
  return send(res, 503, { error: 'backend unavailable', reason: error });
}
