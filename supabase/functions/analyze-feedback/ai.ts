// Copied from supabase/functions/_shared/ai.ts. The dashboard editor stores files flat
// inside the function directory, so a relative import into ../_shared cannot be bundled
// there. Keep the two files identical: src/test/edgeFunctionSharedCopy.test.ts fails if
// they drift apart.
// Shared AI client for Farm Intellect edge functions.
//
// Every text AI call goes through one ordered chain so that a single provider
// outage or free-tier rate limit does not take a feature down:
//
//   Gemini (existing key) -> Groq -> OpenRouter -> Qwen -> Mistral -> NVIDIA
//   -> Cerebras -> Lovable gateway (legacy) -> self-hosted / local endpoint
//
// All the fallback providers are free-tier, open-weight models served through
// OpenAI-compatible endpoints. A provider is only tried when its key (or URL,
// for the local endpoint) is present in the function environment. Keys never
// live in the repo: set them as Supabase function secrets / Vercel env.

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AiImage {
  base64: string;
  mimeType: string;
}

export interface AiResult {
  text: string;
  provider: string;
  model: string;
  ms: number;
}

export interface AiAttempt {
  provider: string;
  status: number | string;
}

export class AiUnavailableError extends Error {
  attempts: AiAttempt[];
  constructor(attempts: AiAttempt[], reason?: string) {
    super(
      "No AI provider could answer this request right now (" +
        (attempts.length
          ? attempts.map((a) => `${a.provider}: ${a.status}`).join(", ")
          : reason || "no provider keys are configured") +
        ")."
    );
    this.name = "AiUnavailableError";
    this.attempts = attempts;
  }
}

type Kind = "gemini" | "openai";

interface Provider {
  id: string;
  kind: Kind;
  envKey: string;
  // For "local" the env value is the full base URL, not a key.
  url: string;
  model: string;
  vision: boolean;
  // Set on providers added purely to keep photo questions working; they are
  // skipped for plain text so they never slow down the common path.
  visionOnly?: boolean;
  jsonMode: boolean;
  // Extra static headers (OpenRouter asks for a referer/title).
  headers?: Record<string, string>;
}

const CHAIN: Provider[] = [
  {
    id: "gemini",
    kind: "gemini",
    envKey: "GEMINI_API_KEY",
    url: "https://generativelanguage.googleapis.com/v1beta/models",
    model: "gemini-flash-lite-latest",
    vision: true,
    jsonMode: true,
  },
  {
    id: "groq",
    kind: "openai",
    envKey: "GROQ_API_KEY",
    url: "https://api.groq.com/openai/v1/chat/completions",
    model: "openai/gpt-oss-120b",
    vision: false,
    jsonMode: true,
  },
  {
    id: "openrouter",
    kind: "openai",
    envKey: "OPENROUTER_API_KEY",
    url: "https://openrouter.ai/api/v1/chat/completions",
    model: "google/gemma-4-31b-it:free",
    vision: true,
    jsonMode: false,
    headers: {
      "HTTP-Referer": "https://farminggamma.vercel.app",
      "X-Title": "Farm Intellect",
    },
  },
  {
    // Photo questions only. OpenRouter lists this one as free with image input,
    // so a missing Gemini key no longer leaves the crop scanner with no way to
    // read a leaf photo.
    id: "openrouter-vl",
    kind: "openai",
    envKey: "OPENROUTER_API_KEY",
    url: "https://openrouter.ai/api/v1/chat/completions",
    model: "nvidia/nemotron-3.5-super-vl:free",
    vision: true,
    visionOnly: true,
    jsonMode: false,
    headers: {
      "HTTP-Referer": "https://farminggamma.vercel.app",
      "X-Title": "Farm Intellect",
    },
  },
  {
    id: "qwen",
    kind: "openai",
    envKey: "QWEN_API_KEY",
    url: "https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions",
    model: "qwen3-30b-a3b-instruct-2507",
    vision: false,
    jsonMode: false,
  },
  {
    id: "mistral",
    kind: "openai",
    envKey: "MISTRAL_API_KEY",
    url: "https://api.mistral.ai/v1/chat/completions",
    model: "mistral-small-latest",
    vision: false,
    jsonMode: true,
  },
  {
    id: "nvidia",
    kind: "openai",
    envKey: "NVIDIA_API_KEY",
    url: "https://integrate.api.nvidia.com/v1/chat/completions",
    model: "nvidia/llama-3.3-nemotron-super-49b-v1",
    vision: false,
    jsonMode: false,
  },
  {
    id: "cerebras",
    kind: "openai",
    envKey: "CEREBRAS_API_KEY",
    url: "https://api.cerebras.ai/v1/chat/completions",
    model: "qwen-3-32b",
    vision: false,
    jsonMode: true,
  },
  {
    id: "lovable",
    kind: "openai",
    envKey: "LOVABLE_API_KEY",
    url: "https://ai.gateway.lovable.dev/v1/chat/completions",
    model: "google/gemini-3-flash-preview",
    vision: true,
    jsonMode: false,
  },
  {
    id: "local",
    kind: "openai",
    envKey: "LOCAL_AI_URL",
    url: "",
    model: "llama3.2",
    vision: false,
    jsonMode: false,
  },
];

const TIMEOUT_MS = 45_000;

function configured(p: Provider): boolean {
  const value = Deno.env.get(p.envKey);
  return Boolean(value && value.trim());
}

function endpoint(p: Provider): string {
  if (p.kind === "gemini") {
    const key = Deno.env.get(p.envKey)!;
    return `${p.url}/${p.model}:generateContent?key=${key}`;
  }
  if (p.id === "local") {
    const base = Deno.env.get(p.envKey)!.replace(/\/+$/, "");
    return base.endsWith("/chat/completions") ? base : `${base}/chat/completions`;
  }
  return p.url;
}

function headers(p: Provider): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (p.kind === "openai") {
    const key = Deno.env.get(p.envKey)!;
    h.Authorization = `Bearer ${key}`;
  }
  return { ...h, ...(p.headers || {}) };
}

function splitMessages(messages: ChatMessage[]) {
  const system = messages
    .filter((m) => m.role === "system")
    .map((m) => m.content)
    .join("\n\n");
  const rest = messages.filter((m) => m.role !== "system");
  return { system, rest };
}

function geminiBody(messages: ChatMessage[], opts: CallOptions, image?: AiImage) {
  const { system, rest } = splitMessages(messages);
  const contents = rest.map((m, i) => {
    const isLast = i === rest.length - 1;
    const parts: Record<string, unknown>[] = [];
    if (isLast && image) {
      parts.push({ inline_data: { mime_type: image.mimeType, data: image.base64 } });
    }
    parts.push({ text: m.content });
    return { role: m.role === "assistant" ? "model" : "user", parts };
  });
  return {
    ...(system ? { system_instruction: { parts: [{ text: system }] } } : {}),
    contents,
    generationConfig: {
      temperature: opts.temperature ?? 0.7,
      maxOutputTokens: opts.maxTokens ?? 2048,
      ...(opts.json ? { response_mime_type: "application/json" } : {}),
    },
  };
}

function openAiBody(p: Provider, messages: ChatMessage[], opts: CallOptions, image?: AiImage) {
  const list = messages.map((m) => ({ role: m.role, content: m.content as unknown }));
  if (image) {
    const last = list[list.length - 1];
    if (last && last.role === "user") {
      last.content = [
        { type: "text", text: String(last.content) },
        { type: "image_url", image_url: { url: `data:${image.mimeType};base64,${image.base64}` } },
      ];
    }
  }
  return {
    model: p.model,
    messages: list,
    temperature: opts.temperature ?? 0.7,
    max_tokens: opts.maxTokens ?? 2048,
    ...(opts.json && p.jsonMode ? { response_format: { type: "json_object" } } : {}),
  };
}

export interface CallOptions {
  temperature?: number;
  maxTokens?: number;
  json?: boolean;
  vision?: boolean;
}

function chainFor(opts: CallOptions): Provider[] {
  return CHAIN.filter(
    (p) => configured(p) && (!opts.vision || p.vision) && (!p.visionOnly || Boolean(opts.vision))
  );
}

/** Try each configured provider in order until one returns text. */
export async function generateText(
  messages: ChatMessage[],
  opts: CallOptions = {}
): Promise<AiResult> {
  const attempts: AiAttempt[] = [];
  for (const p of chainFor(opts)) {
    const started = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(endpoint(p), {
        method: "POST",
        headers: headers(p),
        body: JSON.stringify(
          p.kind === "gemini" ? geminiBody(messages, opts) : openAiBody(p, messages, opts)
        ),
        signal: controller.signal,
      });
      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        console.error(`[ai] ${p.id} failed`, res.status, detail.slice(0, 300));
        attempts.push({ provider: p.id, status: res.status });
        continue;
      }
      const data = await res.json();
      const text =
        p.kind === "gemini"
          ? (data.candidates?.[0]?.content?.parts || [])
              .map((part: { text?: string }) => part.text || "")
              .join("")
          : data.choices?.[0]?.message?.content || "";
      if (!text || !String(text).trim()) {
        console.error(`[ai] ${p.id} returned empty text`);
        attempts.push({ provider: p.id, status: "empty" });
        continue;
      }
      console.log(`[ai] answered by ${p.id} (${p.model}) in ${Date.now() - started}ms`);
      return { text: String(text), provider: p.id, model: p.model, ms: Date.now() - started };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`[ai] ${p.id} threw`, message);
      attempts.push({ provider: p.id, status: message.slice(0, 120) });
    } finally {
      clearTimeout(timer);
    }
  }
  throw new AiUnavailableError(
    attempts,
    opts.vision ? "no vision-capable provider key is configured" : undefined
  );
}

/** Strip markdown fences some models add around JSON. */
export function parseJsonLoose<T>(text: string): T {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = Math.min(
      ...[cleaned.indexOf("["), cleaned.indexOf("{")].filter((i) => i >= 0)
    );
    const end = Math.max(cleaned.lastIndexOf("]"), cleaned.lastIndexOf("}"));
    if (Number.isFinite(start) && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error("The AI response was not valid JSON.");
  }
}

export async function generateJson<T>(
  messages: ChatMessage[],
  opts: CallOptions = {}
): Promise<{ data: T; provider: string; model: string }> {
  const result = await generateText(messages, { ...opts, json: true });
  return { data: parseJsonLoose<T>(result.text), provider: result.provider, model: result.model };
}

export interface StreamHandle {
  stream: ReadableStream<Uint8Array>;
  provider: string;
  model: string;
}

/**
 * Stream a chat completion as OpenAI-style SSE (`data: {"choices":[{"delta":...}]}`)
 * regardless of which provider ends up answering. Falls through to the next
 * provider when a request fails before any bytes arrive.
 */
export async function streamChat(
  messages: ChatMessage[],
  opts: CallOptions & { image?: AiImage } = {}
): Promise<StreamHandle> {
  const attempts: AiAttempt[] = [];
  for (const p of chainFor(opts)) {
    try {
      const url =
        p.kind === "gemini"
          ? endpoint(p).replace(":generateContent?", ":streamGenerateContent?alt=sse&")
          : endpoint(p);
      const body = p.kind === "gemini"
        ? geminiBody(messages, opts, opts.image)
        : { ...openAiBody(p, messages, opts, opts.image), stream: true };
      const res = await fetch(url, {
        method: "POST",
        headers: headers(p),
        body: JSON.stringify(body),
      });
      if (!res.ok || !res.body) {
        const detail = await res.text().catch(() => "");
        console.error(`[ai] stream ${p.id} failed`, res.status, detail.slice(0, 300));
        attempts.push({ provider: p.id, status: res.status });
        continue;
      }
      console.log(`[ai] streaming from ${p.id} (${p.model})`);
      return { stream: toOpenAiSse(res.body, p.kind), provider: p.id, model: p.model };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`[ai] stream ${p.id} threw`, message);
      attempts.push({ provider: p.id, status: message.slice(0, 120) });
    }
  }
  throw new AiUnavailableError(attempts);
}

function toOpenAiSse(body: ReadableStream<Uint8Array>, kind: Kind): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const reader = body.getReader();
  let buffer = "";
  return new ReadableStream({
    async pull(controller) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
          return;
        }
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        let emitted = false;
        for (const raw of lines) {
          const line = raw.endsWith("\r") ? raw.slice(0, -1) : raw;
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === "[DONE]") continue;
          let text = "";
          try {
            const parsed = JSON.parse(payload);
            text =
              kind === "gemini"
                ? (parsed.candidates?.[0]?.content?.parts || [])
                    .map((part: { text?: string }) => part.text || "")
                    .join("")
                : parsed.choices?.[0]?.delta?.content || "";
          } catch {
            continue;
          }
          if (text) {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\n`)
            );
            emitted = true;
          }
        }
        if (emitted) return;
      }
    },
    cancel() {
      reader.cancel().catch(() => {});
    },
  });
}
