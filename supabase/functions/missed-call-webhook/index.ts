import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { toIndianE164 } from "../_shared/phone.ts";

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

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

interface MissedCallPayload {
  phone?: string;
  caller?: string;
  call_id?: string;
  provider?: string;
  language?: string;
  district?: string;
  state?: string;
}

Deno.serve(async (req) => {
  const corsHeaders = corsFor(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ ok: false, error: "Method not allowed" }), {
      status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as MissedCallPayload;
    const rawPhone = body.phone ?? body.caller ?? "";
    const phone = toIndianE164(rawPhone);
    const provider = body.provider ?? "placeholder";

    const { data: existing } = await supabase
      .from("sms_subscribers")
      .select("id")
      .eq("phone", phone)
      .maybeSingle();

    let subscriberId = existing?.id ?? null;
    if (!subscriberId) {
      const { data: inserted, error: insertError } = await supabase
        .from("sms_subscribers")
        .insert({
          name: `MissedCall-${(body.district ?? "Unknown").replace(/\s+/g, "")}-${Date.now()}`,
          phone,
          state: body.state ?? "Unknown",
          district: body.district ?? "Unknown",
          language: body.language ?? "hi",
          source: "missed_call",
          farmer_type: "self",
          plan_tier: "free",
          plan_status: "active",
        })
        .select("id")
        .single();
      if (insertError) throw insertError;
      subscriberId = inserted.id;
    } else {
      await supabase
        .from("sms_subscribers")
        .update({ source: "missed_call", active: true })
        .eq("id", subscriberId);
    }

    await supabase.from("missed_call_events").insert({
      phone,
      provider,
      provider_call_id: body.call_id ?? null,
      status: "processed",
      subscriber_id: subscriberId,
      payload: body as unknown as Record<string, unknown>,
      processed_at: new Date().toISOString(),
    });

    return new Response(JSON.stringify({ ok: true, subscriberId, phone }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("missed-call-webhook error:", error);
    return new Response(JSON.stringify({ ok: false, error: "Could not record the missed call" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
