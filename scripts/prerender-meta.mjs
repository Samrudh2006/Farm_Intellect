// The public routes are separate pages, so each one is served its own HTML
// shell with its own title, description and canonical. Without this every
// sitemap URL returned the same document pointing its canonical at "/", which
// leaves /login, /sms-register, /app, /launch and /reset-password unable to
// rank as pages of their own.
//
// The table below is checked against src/lib/siteRoutes.ts by
// src/lib/publicRoutes.test.ts, so the two cannot drift apart silently.

import fs from 'node:fs';
import path from 'node:path';

export const SITE_ORIGIN = 'https://samrudh2006.github.io/Farm_Intellect';

export const publicRoutes = [
  {
    path: '/login',
    title: 'Sign in — Farm Intellect',
    description: 'Sign in to Farm Intellect to reach your farm records, crop recommendations, weather and mandi prices.',
  },
  {
    path: '/sms-register',
    title: 'SMS alerts registration — Farm Intellect',
    description: 'Register a phone number for Farm Intellect SMS alerts: weather warnings, mandi prices, pest alerts and scheme updates on a keypad phone.',
  },
  {
    path: '/app',
    title: 'Install the app — Farm Intellect',
    description: 'Install Farm Intellect on your phone and open it like a native app, with the same farm records and tools.',
  },
  {
    path: '/launch',
    title: 'Open the app — Farm Intellect',
    description: 'Open Farm Intellect, or install it on your phone to launch it like a native app.',
  },
  {
    path: '/reset-password',
    title: 'Reset your password — Farm Intellect',
    description: 'Reset the password for your Farm Intellect account.',
  },
];

const escapeHtml = (value) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const renderShell = (template, route) => {
  const canonical = `${SITE_ORIGIN}${route.path}`;
  let html = template;

  html = html.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(route.title)}</title>`);
  html = html.replace(
    /<meta name="description" content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${escapeHtml(route.description)}" />`,
  );
  html = html.replace(
    /<link rel="canonical" href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="${canonical}" />`,
  );
  html = html.replace(
    /<meta property="og:url" content="[^"]*"\s*\/?>/,
    `<meta property="og:url" content="${canonical}" />`,
  );
  html = html.replace(
    /<meta property="og:title" content="[^"]*"\s*\/?>/,
    `<meta property="og:title" content="${escapeHtml(route.title)}" />`,
  );
  html = html.replace(
    /<meta property="og:description" content="[^"]*"\s*\/?>/,
    `<meta property="og:description" content="${escapeHtml(route.description)}" />`,
  );
  return html;
};

const run = () => {
  const distDir = path.resolve(process.argv[2] || 'dist');
  const templatePath = path.join(distDir, 'index.html');
  if (!fs.existsSync(templatePath)) {
    console.error(`prerender-meta: ${templatePath} not found, run the build first`);
    process.exitCode = 1;
    return;
  }
  const template = fs.readFileSync(templatePath, 'utf8');

  for (const route of publicRoutes) {
    const dir = path.join(distDir, route.path.replace(/^\//, ''));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), renderShell(template, route));
    console.log(`prerender-meta: ${route.path} -> ${path.relative(distDir, path.join(dir, 'index.html'))}`);
  }

  // GitHub Pages serves 404.html for any path it has no file for. Shipping the
  // app shell there lets a cold deep link (for example /farmer/dashboard) boot
  // the SPA instead of GitHub's own 404.
  const fallback = path.join(distDir, '404.html');
  fs.writeFileSync(fallback, template);
  console.log('prerender-meta: 404.html -> SPA fallback for deep links');
};

if (process.argv[1] && process.argv[1].endsWith('prerender-meta.mjs')) {
  run();
}
