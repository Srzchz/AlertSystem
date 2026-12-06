import { API_URL } from './config';

const TIMEOUT_MS = 12000;

// A request that hangs on a weak signal is treated like "offline" so the SMS fallback can take over.
export async function api(path, { method = 'GET', body, deviceId, timeoutMs = TIMEOUT_MS } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(deviceId && { 'X-Device-Id': deviceId }) },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch {
    const err = new Error('Cannot reach the server');
    err.offline = true;
    throw err;
  } finally {
    clearTimeout(timer);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}
