import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The edge functions run on Deno, where secrets come from Deno.env. The chain
// reads them lazily on every call, so a small stand-in is enough to test it.
const env: Record<string, string> = {};
(globalThis as unknown as { Deno: { env: { get: (key: string) => string | undefined } } }).Deno = {
  env: { get: (key: string) => env[key] },
};

async function load() {
  return await import('../../supabase/functions/_shared/ai');
}

function setKeys(keys: Record<string, string>) {
  for (const k of Object.keys(env)) delete env[k];
  Object.assign(env, keys);
}

const okJson = (text: string) =>
  new Response(JSON.stringify({ choices: [{ message: { content: text } }] }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

const failJson = (status: number) => new Response('{"error":"nope"}', { status });

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  setKeys({});
});

describe('generateText provider chain', () => {
  it('answers with the first configured provider when it works', async () => {
    setKeys({ GROQ_API_KEY: 'g', OPENROUTER_API_KEY: 'o' });
    fetchMock.mockResolvedValueOnce(okJson('Wheat needs 4 irrigations.'));
    const { generateText } = await load();

    const result = await generateText([{ role: 'user', content: 'wheat irrigation?' }]);

    expect(result.text).toBe('Wheat needs 4 irrigations.');
    expect(result.provider).toBe('groq');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('falls through to the next provider when the first one fails', async () => {
    setKeys({ GROQ_API_KEY: 'g', OPENROUTER_API_KEY: 'o' });
    fetchMock.mockResolvedValueOnce(failJson(429)).mockResolvedValueOnce(okJson('Try drip irrigation.'));
    const { generateText } = await load();

    const result = await generateText([{ role: 'user', content: 'water saving?' }]);

    expect(result.provider).toBe('openrouter');
    expect(result.text).toBe('Try drip irrigation.');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('treats an empty answer as a failure and keeps going', async () => {
    setKeys({ GROQ_API_KEY: 'g', OPENROUTER_API_KEY: 'o' });
    fetchMock.mockResolvedValueOnce(okJson('   ')).mockResolvedValueOnce(okJson('Real answer.'));
    const { generateText } = await load();

    const result = await generateText([{ role: 'user', content: 'pest?' }]);

    expect(result.provider).toBe('openrouter');
    expect(result.text).toBe('Real answer.');
  });

  it('keeps going when a provider throws', async () => {
    setKeys({ GROQ_API_KEY: 'g', MISTRAL_API_KEY: 'm' });
    fetchMock.mockRejectedValueOnce(new Error('network down')).mockResolvedValueOnce(okJson('From mistral.'));
    const { generateText } = await load();

    const result = await generateText([{ role: 'user', content: 'scheme?' }]);

    expect(result.provider).toBe('mistral');
  });

  it('only tries providers whose key is configured', async () => {
    setKeys({ CEREBRAS_API_KEY: 'c' });
    fetchMock.mockResolvedValueOnce(okJson('From cerebras.'));
    const { generateText } = await load();

    const result = await generateText([{ role: 'user', content: 'hi' }]);

    expect(result.provider).toBe('cerebras');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('throws an honest error listing the attempts when nothing is configured', async () => {
    setKeys({});
    const { generateText, AiUnavailableError } = await load();

    await expect(generateText([{ role: 'user', content: 'hi' }])).rejects.toBeInstanceOf(AiUnavailableError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports every attempt when all configured providers fail', async () => {
    setKeys({ GROQ_API_KEY: 'g', OPENROUTER_API_KEY: 'o' });
    fetchMock.mockResolvedValue(failJson(500));
    const { generateText, AiUnavailableError } = await load();

    const error = await generateText([{ role: 'user', content: 'hi' }]).catch((e) => e);

    expect(error).toBeInstanceOf(AiUnavailableError);
    expect(error.attempts).toEqual([
      { provider: 'groq', status: 500 },
      { provider: 'openrouter', status: 500 },
    ]);
  });

  it('skips providers that cannot take images when a vision answer is needed', async () => {
    setKeys({ GROQ_API_KEY: 'g', OPENROUTER_API_KEY: 'o' });
    fetchMock.mockResolvedValueOnce(okJson('Leaf has blight.'));
    const { generateText } = await load();

    const result = await generateText([{ role: 'user', content: 'what is wrong with this leaf?' }], { vision: true });

    expect(result.provider).toBe('openrouter');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('parseJsonLoose', () => {
  it('strips markdown fences', async () => {
    const { parseJsonLoose } = await load();
    expect(parseJsonLoose('```json\n{"a":1}\n```')).toEqual({ a: 1 });
  });
});
