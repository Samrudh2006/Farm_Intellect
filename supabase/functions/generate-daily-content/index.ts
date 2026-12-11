import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { generateJson } from "../_shared/ai.ts";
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
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
});

serve(async (req) => {
  const corsHeaders = corsFor(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const systemPrompt = `You are an AI Content Engine for 'Farm Intellect', an Indian agricultural app.
Generate exactly ONE farming tip, ONE weather-based advisory, and ONE crop calendar task for today's date: ${new Date().toISOString()}.
Output MUST be a valid JSON array of objects with the properties: "content" (string) and "type" (one of: 'tip', 'alert', 'calendar', 'advisory').`;

    const { data: contents } = await generateJson<{ content: string; type: string }[]>([
      { role: "system", content: systemPrompt },
      { role: "user", content: "Generate the daily content." },
    ]);

    const inserts = contents.map((c: any) => ({
      content: c.content,
      type: c.type,
      published: true // auto-publish
    }));

    await supabase.from("social_posts").insert(inserts);

    return new Response(JSON.stringify({ success: true, count: inserts.length }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (e) {
    console.error("Error generating daily content:", e);
    return new Response(JSON.stringify({ error: "Failed to generate daily content" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
