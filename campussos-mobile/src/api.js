import { API_URL } from './config';

<<<<<<< HEAD
export async function api(path, { method = 'GET', body, token } = {}) {
=======
const TIMEOUT_MS = 12000;

// A request that hangs on a weak signal is treated like "offline" so the SMS fallback can take over.
export async function api(path, { method = 'GET', body, deviceId } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9
  let res;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method,
<<<<<<< HEAD
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: body ? JSON.stringify(body) : undefined,
=======
      headers: { 'Content-Type': 'application/json', ...(deviceId && { 'X-Device-Id': deviceId }) },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9
    });
  } catch {
    const err = new Error('Cannot reach the server');
    err.offline = true;
    throw err;
<<<<<<< HEAD
=======
  } finally {
    clearTimeout(timer);
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}
