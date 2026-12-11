import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ALLOWED_ORIGINS = new Set([
  "https://samrudh2006.github.io",
  "https://farminggamma.vercel.app",
  "http://localhost:5173",
  "http://localhost:3000",
]);
// A Vercel preview deployment of farming_gamma has its own origin per deploy.
const PREVIEW_ORIGIN = /^https:\/\/farming-gamma-[a-z0-9-]+\.vercel\.app$/;

const allowedOrigin = (origin: string | null): string =>
  origin && (ALLOWED_ORIGINS.has(origin) || PREVIEW_ORIGIN.test(origin))
    ? origin
    : "https://samrudh2006.github.io";

const corsFor = (req: Request) => ({
  "Access-Control-Allow-Origin": allowedOrigin(req.headers.get("Origin")),
  "Vary": "Origin",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
});

const CACHE_TTL_MS = 15 * 60 * 1000;
const SOURCE_NAME = "vegetablemarketprice.com (retail vegetable prices)";
const cache = new Map<string, { at: number; prices: any[] }>();

async function fetchWithTimeout(url: string, ms = 5000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try { return await fetch(url, { signal: ctrl.signal }); }
  finally { clearTimeout(t); }
}

serve(async (req) => {
  const corsHeaders = corsFor(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Authenticate the request
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { state } = await req.json();

    if (!state || typeof state !== "string" || state.length > 100) {
      return new Response(JSON.stringify({ error: "State is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // The upstream feed is a retail vegetable price site. It keys a state by a
    // slug of lower-case letters and digits: "Andhra Pradesh" is /andhrapradesh
    // there, and "andhra pradesh" returns 404.
    const slug = state.toLowerCase().replace(/[^a-z0-9]/g, "");
    const cacheKey = slug;
    const cached = cache.get(cacheKey);
    const now = Date.now();

    if (cached && now - cached.at < CACHE_TTL_MS) {
      return new Response(JSON.stringify({ prices: cached.prices, source: "cache", sourceName: SOURCE_NAME, basis: "retail" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let prices: any[] = [];
    let source: "live" | "unavailable" = "unavailable";

    try {
      const today = new Date().toISOString().split('T')[0];
      const url = `https://vegetablemarketprice.com/api/dataapi/market/${slug}/daywisedata?date=${today}`;
      const res = await fetchWithTimeout(url, 8000);

      if (res.ok) {
        const data = await res.json();
        if (data.data && Array.isArray(data.data)) {
          prices = data.data.slice(0, 20).map((r: any) => {
            // The feed publishes a retail price per kilogram and a published
            // retail range. It publishes no mandi price and no market name, so
            // this response carries neither.
            const perKg = Number(r.price);
            return {
              crop: r.vegetablename,
              retailPricePerKg: Number.isFinite(perKg) && perKg > 0 ? perKg : null,
              retailRange: typeof r.retailprice === "string" && r.retailprice.trim() ? r.retailprice.trim() : null,
              unit: typeof r.units === "string" && r.units.trim() ? r.units.trim() : "1kg",
              date: today,
              state,
            };
          });

          if (prices.length > 0) {
            source = "live";
            cache.set(cacheKey, { at: now, prices });
          }
        }
      }
    } catch (e) {
      console.error("vegetablemarketprice API fetch error/timeout:", e);
    }

    // No live data means no data. These are retail prices per kilogram from a
    // retail price site, and they are labelled as that. They are not mandi
    // rates; mandi rates need the official AGMARKNET feed.
    return new Response(JSON.stringify({ prices, source, sourceName: SOURCE_NAME, basis: "retail" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("market-prices error:", e);
    return new Response(JSON.stringify({ error: "Could not load market prices right now" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
