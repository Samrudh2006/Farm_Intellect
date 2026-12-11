# Hosting notes

## Deep links answer HTTP 404 on GitHub Pages, and that is expected

A direct load of any app route, for example
`https://samrudh2006.github.io/Farm_Intellect/admin/settings`, returns status
404 with the app shell as the body. The deploy workflow copies `dist/index.html`
to `dist/404.html`, and GitHub Pages answers an unknown path with that file, so
the app boots and renders correctly while the status code stays 404.

This is a host limitation, not an app defect: Pages has no rewrite rules.
Do not "fix" it in the router. It goes away on any host that rewrites unknown
paths to `index.html` (the repo already carries a `vercel.json`).

Checked on 2026-12-11: `/admin/settings` and `/admin/profile` both answer 404
and both render (902 and 373 characters of content).
