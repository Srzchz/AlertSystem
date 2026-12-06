// Multi-provider AI with automatic failover.
// Providers are tried in order. If one hits its limit (rate limit / quota), has a bad key, is down,
// or returns something unusable, the next one answers, and the failed one rests for a while.

const DEFS = {
  openai: { type: 'openai', baseUrl: 'https://api.openai.com/v1', json: true },
  gemini: { type: 'openai', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', json: false },
  groq: { type: 'openai', baseUrl: 'https://api.groq.com/openai/v1', json: true },
  openrouter: { type: 'openai', baseUrl: 'https://openrouter.ai/api/v1', json: false },
  anthropic: { type: 'anthropic', baseUrl: 'https://api.anthropic.com/v1', json: false },
};

const ATTEMPT_TIMEOUT_MS = 10_000; // one provider
const TOTAL_BUDGET_MS = 24_000; // all providers together (the phone waits up to 30 s)
const cooldownUntil = new Map(); // provider name -> timestamp

// Empty values and the YOUR-... placeholders from .env.example count as "not set"
const env = (name, key) => {
  const v = process.env[`${name.toUpperCase()}_${key}`]?.trim();
  return v && !/^YOUR-/i.test(v) ? v : undefined;
};

// Providers that have both a key and a model, in the order from AI_PROVIDERS (default: all known ones).
export function configuredProviders() {
  const order = (process.env.AI_PROVIDERS || Object.keys(DEFS).join(','))
    .split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  const list = [];
  for (const name of [...new Set(order)]) {
    const def = DEFS[name] || (env(name, 'BASE_URL') ? { type: 'openai', json: false } : null); // custom OpenAI-compatible
    const key = env(name, 'API_KEY');
    const model = env(name, 'MODEL');
    if (!def || !key || !model) continue;
    const jsonOverride = env(name, 'JSON_MODE');
    list.push({
      name, type: def.type, key, model,
      baseUrl: (env(name, 'BASE_URL') || def.baseUrl).replace(/\/+$/, ''),
      json: jsonOverride ? jsonOverride === 'true' : def.json,
    });
  }
  return list;
}

export function logProviders() {
  const names = configuredProviders().map((p) => p.name);
  console.log(names.length
    ? `First-aid AI providers (failover order): ${names.join(' -> ')}`
    : 'First-aid AI: no provider configured, the app will show the Red Cross guidance text without AI');
}

// ---- helpers ----------------------------------------------------------------------------------

class ProviderError extends Error {
  constructor(message, { status, cooldownMs = 60_000 } = {}) {
    super(message);
    this.status = status;
    this.cooldownMs = cooldownMs;
  }
}

// How long a failing provider should rest, based on what went wrong.
function classify(status, bodyText, retryAfter) {
  const body = (bodyText || '').toLowerCase();
  if (status === 429) {
    const secs = Number(retryAfter);
    const quota = /quota|billing|exceeded your current|credit/.test(body);
    const ms = quota ? 10 * 60_000 : Number.isFinite(secs) && secs > 0 ? Math.min(secs * 1000, 10 * 60_000) : 60_000;
    return { reason: quota ? 'quota exhausted' : 'rate limited', cooldownMs: ms };
  }
  if (status === 401 || status === 403) return { reason: 'key rejected', cooldownMs: 10 * 60_000 };
  if (status === 402) return { reason: 'payment required', cooldownMs: 10 * 60_000 };
  if (status === 400 || status === 404) return { reason: 'request or model rejected', cooldownMs: 5 * 60_000 };
  if (status >= 500) return { reason: 'provider error', cooldownMs: 30_000 };
  return { reason: `HTTP ${status}`, cooldownMs: 60_000 };
}

// Models sometimes wrap JSON in code fences or add a sentence around it.
function parseJson(text) {
  const t = String(text || '').replace(/^```(?:json)?\s*|\s*```$/gi, '').trim();
  try { return JSON.parse(t); } catch { /* try to cut out the object */ }
  const a = t.indexOf('{'); const b = t.lastIndexOf('}');
  if (a !== -1 && b > a) return JSON.parse(t.slice(a, b + 1));
  throw new Error('not JSON');
}

// Anthropic wants the first turn from the user and strictly alternating roles.
function normalizeTurns(turns) {
  const out = [];
  for (const m of turns) {
    if (!out.length && m.role !== 'user') continue;
    if (out.length && out[out.length - 1].role === m.role) out[out.length - 1].content += `\n${m.content}`;
    else out.push({ role: m.role, content: m.content });
  }
  return out;
}

async function callProvider(p, messages, timeoutMs) {
  let url; let headers; let body;
  if (p.type === 'anthropic') {
    url = `${p.baseUrl}/messages`;
    headers = { 'Content-Type': 'application/json', 'x-api-key': p.key, 'anthropic-version': '2023-06-01' };
    body = {
      model: p.model, max_tokens: 1024,
      system: messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n'),
      messages: normalizeTurns(messages.filter((m) => m.role !== 'system')),
    };
  } else {
    url = `${p.baseUrl}/chat/completions`;
    headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${p.key}` };
    body = { model: p.model, messages, ...(p.json && { response_format: { type: 'json_object' } }) };
  }

  let res;
  try {
    res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(timeoutMs) });
  } catch (e) {
    throw new ProviderError(e.name === 'TimeoutError' ? 'timed out' : 'network error', { cooldownMs: 30_000 });
  }
  if (!res.ok) {
    const text = (await res.text().catch(() => '')).slice(0, 300);
    const { reason, cooldownMs } = classify(res.status, text, res.headers.get('retry-after'));
    throw new ProviderError(`${reason} (HTTP ${res.status})`, { status: res.status, cooldownMs });
  }
  const data = await res.json().catch(() => null);
  const content = p.type === 'anthropic'
    ? data?.content?.filter((b) => b.type === 'text').map((b) => b.text).join('')
    : data?.choices?.[0]?.message?.content;
  try {
    return parseJson(content);
  } catch {
    throw new ProviderError('unusable reply', { cooldownMs: 0 }); // try the next one, but do not bench this one
  }
}

// Returns { data, provider } from the first provider that works, or null when none can answer.
export async function askAI(messages) {
  const all = configuredProviders();
  const now = Date.now();
  // Providers that are resting go last instead of being skipped, so we still try them if everything else fails.
  const ready = all.filter((p) => (cooldownUntil.get(p.name) || 0) <= now);
  const resting = all.filter((p) => (cooldownUntil.get(p.name) || 0) > now);
  const deadline = now + TOTAL_BUDGET_MS;

  for (const p of [...ready, ...resting]) {
    const left = deadline - Date.now();
    if (left < 2000) break;
    try {
      const data = await callProvider(p, messages, Math.min(ATTEMPT_TIMEOUT_MS, left));
      if (data && typeof data === 'object') {
        cooldownUntil.delete(p.name);
        if (p !== all[0]) console.warn(`[ai] answered by fallback provider: ${p.name}`);
        return { data, provider: p.name };
      }
    } catch (e) {
      const ms = e.cooldownMs ?? 60_000;
      if (ms > 0) cooldownUntil.set(p.name, Date.now() + ms);
      console.error(`[ai] ${p.name} failed: ${e.message}${ms ? `; resting ${Math.round(ms / 1000)}s` : ''}`);
    }
  }
  return null;
}
