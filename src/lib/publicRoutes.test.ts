import { describe, expect, it } from "vitest";
import { publicRoutes, renderShell, SITE_ORIGIN } from "../../scripts/prerender-meta.mjs";
import { siteRoutes } from "./siteRoutes";

const shell = `<!doctype html><html><head>
<title>Root title</title>
<meta name="description" content="root description" />
<link rel="canonical" href="${SITE_ORIGIN}/" />
<meta property="og:url" content="${SITE_ORIGIN}" />
<meta property="og:title" content="root og" />
<meta property="og:description" content="root og description" />
</head><body></body></html>`;

describe("prerendered public route shells", () => {
  it("covers every public page the sitemap lists", () => {
    for (const route of publicRoutes) {
      const configured = siteRoutes.find((r) => r.path === route.path);
      expect(configured, route.path).toBeDefined();
    }
  });

  it("gives each route its own title and canonical", () => {
    const canonicals = new Set<string>();
    const titles = new Set<string>();
    for (const route of publicRoutes) {
      const html = renderShell(shell, route);
      const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
      const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
      expect(canonical, route.path).toBe(`${SITE_ORIGIN}${route.path}`);
      expect(title, route.path).toBe(route.title);
      expect(html).toContain(`<meta property="og:url" content="${SITE_ORIGIN}${route.path}" />`);
      expect(html).toContain(`<meta name="description" content="${route.description}" />`);
      canonicals.add(canonical!);
      titles.add(title!);
    }
    expect(canonicals.size).toBe(publicRoutes.length);
    expect(titles.size).toBe(publicRoutes.length);
  });

  it("never leaves the root canonical on a sub-page", () => {
    for (const route of publicRoutes) {
      const html = renderShell(shell, route);
      expect(html).not.toContain(`<link rel="canonical" href="${SITE_ORIGIN}/" />`);
    }
  });
});
