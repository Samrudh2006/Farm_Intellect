import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { generateJson } from "../_shared/ai.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Replace with Deno.env in production
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false },
});

// A system prompt telling Gemini exactly how to extract the schema
const SYSTEM_PROMPT = `
You are an expert AI for Farm Intellect. You read agricultural scheme documents, press releases, or raw text and extract the details into a STRICT JSON format. 
Your output MUST be a valid JSON array of objects, with NO Markdown wrapping (no \`\`\`json).

Each object must perfectly match this TypeScript interface:
{
  "id": "unique-kebab-case-string",
  "title": "Full Name of Scheme",
  "description": "A 1-2 sentence summary of what the scheme provides.",
  "category": "subsidy" | "loan" | "insurance" | "training" | "equipment",
  "amount": "The financial benefit (e.g., '₹6,000/year' or '50% subsidy')",
  "eligibility": ["Rule 1", "Rule 2", "Rule 3"],
  "deadline": "e.g., 'Ongoing' or a specific date",
  "status": "active" | "ending_soon" | "upcoming",
  "state": "All India" or a specific state name,
  "documents": ["Aadhaar Card", "Land Records", etc.],
  "target_farmer_types": array of ["marginal", "small", "large", "tenant", "fpo"],
  "interest_focus": array of ["income", "insurance", "credit", "equipment", "training"],
  "irrigation_needs": array of ["low", "medium", "high"],
  "min_land_holding": number (optional, e.g. 0),
  "max_land_holding": number (optional, e.g. 5),
  "requires_documents": boolean,
  "crop_focus": ["wheat", "rice", "all"],
  "apply_url": "https://url-to-apply",
  "learn_more_url": "https://url-to-learn"
}
`;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { text, url } = await req.json();
    
    if (!text && !url) {
      throw new Error("You must provide raw 'text' or a 'url' to parse.");
    }

    let rawText = text as string | undefined;
    if (!rawText && url) {
      const page = await fetch(url as string);
      if (!page.ok) throw new Error(`Could not read that page (${page.status}).`);
      rawText = (await page.text()).substring(0, 15000);
    }
    if (!rawText) throw new Error("Nothing to parse: no text was provided.");

    const { data: parsed } = await generateJson<unknown>([
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: `Parse this scheme information into JSON:\n\n${rawText}` },
      ]);
    const schemes = Array.isArray(parsed) ? parsed : [parsed];

    // Insert into Supabase
    const { data: inserted, error: insertError } = await supabase
        .from('schemes')
        .upsert(schemes, { onConflict: 'id' })
        .select();

    if (insertError) {
        throw new Error("Supabase insert failed: " + insertError.message);
    }

    return new Response(
      JSON.stringify({ ok: true, message: `Successfully upserted ${schemes.length} schemes.`, schemes: inserted }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error("Scrape Scheme Error:", e);
    return new Response(
      JSON.stringify({ ok: false, error: (e as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
