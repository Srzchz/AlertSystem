import { Router } from 'express';
import { supabase, unwrap } from '../db.js';
import { toClient } from '../models/Incident.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { DEVICE_RE, clip } from '../lib/validate.js';
import { generateGuidance, URGENT_NOTICE } from '../lib/firstAid.js';

const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOO_MANY = 'Too many questions. Please wait a few minutes, or call the infirmary.';

// AI calls cost money, so keep a tight per-phone limit.
const perIp = rateLimit({ windowMs: 10 * 60_000, max: 200, key: (req) => req.ip, message: TOO_MANY });
const perDevice = rateLimit({ windowMs: 10 * 60_000, max: 25, key: (req) => req.get('x-device-id') || req.ip, message: TOO_MANY });

// Load an incident only if it belongs to the calling phone (device id works like a password).
async function ownIncident(req, id) {
  const deviceId = req.get('x-device-id');
  if (!DEVICE_RE.test(deviceId || '')) return { error: [400, 'Unknown device'] };
  if (!UUID_RE.test(id || '')) return { error: [404, 'Incident not found'] };
  const row = unwrap(await supabase.from('incidents').select('*').eq('id', id).maybeSingle());
  if (!row || row.device_id !== deviceId) return { error: [404, 'Incident not found'] };
  return { incident: toClient(row) };
}

export default function firstAidRoutes() {
  const router = Router();
  router.use(perIp, perDevice);

  // Tips right after a report, based on what the reporter entered
  router.post('/incident/:id', wrap(async (req, res) => {
    const { incident, error } = await ownIncident(req, req.params.id);
    if (error) return res.status(error[0]).json({ error: error[1] });
    const out = await generateGuidance({ incident, mode: 'tips' });
    res.json({ ...out, urgentNotice: out.urgent ? URGENT_NOTICE : undefined });
  }));

  // Follow-up chat. The phone sends the recent conversation; nothing is stored on the server.
  router.post('/chat', wrap(async (req, res) => {
    const { incidentId, messages } = req.body || {};
    const history = (Array.isArray(messages) ? messages : [])
      .filter((m) => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string')
      .slice(-12)
      .map((m) => ({ role: m.role, content: clip(m.content, 500) }));
    if (!history.length || history[history.length - 1].role !== 'user')
      return res.status(400).json({ error: 'Ask a question first' });

    let incident = null;
    if (incidentId) {
      const found = await ownIncident(req, incidentId);
      if (found.error) return res.status(found.error[0]).json({ error: found.error[1] });
      incident = found.incident;
    } else if (!DEVICE_RE.test(req.get('x-device-id') || '')) {
      return res.status(400).json({ error: 'Unknown device' });
    }
    // match sources on the latest two questions so an old topic does not keep pulling in its guidance
    const question = history.filter((m) => m.role === 'user').slice(-2).map((m) => m.content).join(' ');
    const out = await generateGuidance({ incident, history, question, mode: 'chat' });
    res.json({ ...out, urgentNotice: out.urgent ? URGENT_NOTICE : undefined });
  }));

  return router;
}
