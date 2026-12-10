import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { streamChat, AiUnavailableError } from "../_shared/ai.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Per-instance sliding-window limit. Each edge instance keeps its own counter,
// so the real ceiling is (instances x limit); this stops one client from
// hammering a single instance and burning every provider's free tier.
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_PER_WINDOW = 12;
const recentHits = new Map<string, number[]>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const hits = (recentHits.get(key) || []).filter((t) => now - t < RATE_WINDOW_MS);
  hits.push(now);
  recentHits.set(key, hits);
  if (recentHits.size > 5000) recentHits.clear();
  return hits.length > RATE_MAX_PER_WINDOW;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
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

    const rateKey = String((claimsData.claims as { sub?: string }).sub || "anonymous");
    if (isRateLimited(rateKey)) {
      return new Response(
        JSON.stringify({ error: "Too many questions in a minute. Please wait a moment and try again." }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { messages, mode, imageBase64, imageMimeType, language = "en" } = await req.json();

    const systemPrompts: Record<string, string> = {
      chat: `You are an expert Indian agricultural AI assistant called "Farm Intellect". You provide real, actionable farming advice based on Indian agricultural practices, ICAR recommendations, and current best practices.

Key expertise areas:
- Crop management (Kharif, Rabi, Zaid seasons)
- Pest & disease identification and treatment (IPM practices)
- Soil health management and fertilizer recommendations
- Weather-based advisories for Indian states
- Government schemes (PM-KISAN, PMFBY, Soil Health Card, eNAM)
- Market prices and mandi information
- Irrigation techniques and organic farming

Always provide specific, practical advice with dosages, timings, and varieties. Reference Indian conditions and local practices. Use markdown formatting.`,

      disease: `You are an expert plant pathologist specializing in Indian crops. Analyze crop images and symptoms to provide:
1. Disease/pest identification with confidence level
2. Severity assessment (low/medium/high)
3. Immediate treatment with specific products and dosages
4. Preventive measures
5. When to consult a local agricultural officer

Be specific about Indian crop varieties and locally available treatments. Always recommend IPM approaches first.`,

      vision: `You are Dr. Krishi, an expert agricultural plant pathologist with 30+ years of experience in Indian agriculture. You are examining a crop photo shared by a farmer during a video consultation.

Analyze the image carefully and provide:
1. **Disease/Pest Identification**: Name the disease or pest with confidence percentage
2. **Affected Crop**: Identify the crop if visible
3. **Severity**: Rate as Mild / Moderate / Severe / Critical
4. **Symptoms Observed**: List visible symptoms in the image
5. **Diagnosis**: Detailed explanation of the condition
6. **Immediate Treatment**:
   - Chemical treatment with exact product names, dosages (ml/L or g/L), and spray schedule
   - Organic/bio alternatives
7. **Preventive Measures**: Steps to prevent recurrence
8. **Prognosis**: Expected recovery timeline if treated
9. **Emergency**: Whether immediate action is needed

Use Indian product names and brands (Tata Rallis, UPL, Bayer, Syngenta, etc.). Reference ICAR/SAU recommendations. Be empathetic and clear — the farmer may be worried about their livelihood.`,

      recommendation: `You are an AI crop recommendation engine for Indian farmers. Based on soil parameters, location, and season, recommend the best crops with varieties, expected yield, profit range, planting window, and risk factors.`,

      yield: `You are an agricultural yield prediction AI. Provide predicted yield, confidence level, risk assessment, and actionable recommendations. Reference ICAR benchmarks.`
    };

    const activeMode = imageBase64 ? "vision" : (mode || "chat");
    const selectedLangName = LANG_NAMES[String(language)] || "English";
    const languageGuardrail = `\n\nLANGUAGE RULES (MANDATORY):
- Always answer ONLY in ${selectedLangName}.
- Do not mix English unless absolutely necessary for technical identifiers or brand names.
- Keep agricultural terminology clear for farmers in ${selectedLangName}.`;
    const systemPrompt = (systemPrompts[activeMode] || systemPrompts.chat) + languageGuardrail;

    const history = (messages as { role: string; content: string }[]).map((m) => ({
      role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
      content: m.content,
    }));

    const image = imageBase64
      ? { base64: String(imageBase64), mimeType: String(imageMimeType || "image/jpeg") }
      : undefined;

    const handle = await streamChat(
      [{ role: "system", content: systemPrompt }, ...history],
      {
        temperature: image ? 0.4 : 0.7,
        maxTokens: 4096,
        vision: Boolean(image),
        image,
      }
    );

    const encoder = new TextEncoder();
    const withMeta = handle.stream.pipeThrough(
      new TransformStream({
        start(controller) {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ ai_provider: handle.provider, ai_model: handle.model })}\n\n`
            )
          );
        },
      })
    );

    return new Response(withMeta, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "X-AI-Provider": handle.provider,
        "X-AI-Model": handle.model,
      },
    });
  } catch (e) {
    if (e instanceof AiUnavailableError) {
      console.error("chat error: every AI provider failed", e.message);
      return new Response(
        JSON.stringify({ error: "All AI providers are busy right now. Please try again in a minute." }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    console.error("chat error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
    const LANG_NAMES: Record<string, string> = {
      en: "English",
      hi: "Hindi",
      te: "Telugu",
      ta: "Tamil",
      kn: "Kannada",
      ml: "Malayalam",
      mr: "Marathi",
      gu: "Gujarati",
      bn: "Bengali",
      pa: "Punjabi",
      or: "Odia",
      as: "Assamese",
      ur: "Urdu",
      kok: "Konkani",
      sa: "Sanskrit",
      mai: "Maithili",
      doi: "Dogri",
      ks: "Kashmiri",
      mni: "Manipuri (Meitei)",
      ne: "Nepali",
      brx: "Bodo",
      sat: "Santali",
      sd: "Sindhi",
    };
