import { Router } from 'express';
<<<<<<< HEAD
import Incident, { CATEGORIES } from '../models/Incident.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

export default function incidentRoutes(io) {
  const router = Router();
  router.use(requireAuth);

  // User sends an SOS
  router.post('/', wrap(async (req, res) => {
    const { forSelf, patient, nature, category, patientStatus, location } = req.body || {};
    if (!CATEGORIES.includes(category)) return res.status(400).json({ error: 'Choose an alert category' });
    if (!location || typeof location.lat !== 'number' || typeof location.lng !== 'number')
      return res.status(400).json({ error: 'Location is required' });

    const incident = await Incident.create({
      reporter: req.user._id,
      forSelf: forSelf !== false,
      patient: forSelf === false ? patient : { ...(patient || {}), name: req.user.name },
      nature, category, patientStatus, location, source: 'APP',
    });
    const full = await incident.populate('reporter', 'name phone email');
    io.to('responders').emit('incident:new', full);
    res.status(201).json(full);
  }));

  // The current user's own incident log
  router.get('/mine', wrap(async (req, res) => {
    const items = await Incident.find({ reporter: req.user._id }).sort({ createdAt: -1 }).limit(100);
    res.json(items);
  }));

  // Responders: all records with optional filters
  router.get('/', requireRole('responder', 'admin'), wrap(async (req, res) => {
    const { status, category, from, to } = req.query;
    const q = {};
    if (status) q.status = status;
    if (category) q.category = category;
    if (from || to) q.createdAt = { ...(from && { $gte: new Date(from) }), ...(to && { $lte: new Date(to) }) };
    const items = await Incident.find(q)
      .sort({ createdAt: -1 })
      .limit(500)
      .populate('reporter', 'name phone email')
      .populate('handledBy', 'name');
    res.json(items);
=======
import { supabase, unwrap } from '../db.js';
import { CATEGORIES, PATIENT_STATUSES, STATUSES, INCIDENT_SELECT, toClient } from '../models/Incident.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { DEVICE_RE, PHONE_RE, clip } from '../lib/validate.js';

const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

const TOO_MANY = 'Too many alerts sent. If this is an emergency, call the infirmary directly.';
// Campus Wi-Fi shares one public IP, so the per-IP limit is generous and the per-phone limit is the real guard.
const perIp = rateLimit({ windowMs: 10 * 60_000, max: 120, key: (req) => req.ip, message: TOO_MANY });
const perDevice = rateLimit({ windowMs: 10 * 60_000, max: 8, key: (req) => req.get('x-device-id') || req.ip, message: TOO_MANY });

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);

export default function incidentRoutes(io) {
  const router = Router();

  // ---- Mobile app (no login): identified only by the phone's X-Device-Id header ----

  // Anyone can send an SOS
  router.post('/', perIp, perDevice, wrap(async (req, res) => {
    const deviceId = req.get('x-device-id');
    if (!DEVICE_RE.test(deviceId || '')) return res.status(400).json({ error: 'Unknown device. Restart the app and try again.' });

    const { forSelf, patient, nature, category, patientStatus, location, reporter } = req.body || {};
    if (!CATEGORIES.includes(category)) return res.status(400).json({ error: 'Choose an alert category' });

    const reporterName = clip(reporter?.name, 80);
    const reporterPhone = clip(reporter?.phone, 20);
    if (!reporterName || !PHONE_RE.test(reporterPhone))
      return res.status(400).json({ error: 'Your name and a valid mobile number are required so the infirmary can reach you' });

    const lat = num(location?.lat);
    const lng = num(location?.lng);
    const hasCoords = lat !== undefined && lng !== undefined && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
    const description = clip(location?.description, 200);
    if (!hasCoords && !description) return res.status(400).json({ error: 'Location is required' });

    const isSelf = forSelf !== false;
    const age = num(patient?.age);
    const row = unwrap(await supabase.from('incidents').insert({
      reporter_name: reporterName,
      reporter_phone: reporterPhone,
      device_id: deviceId,
      for_self: isSelf,
      patient_name: isSelf ? reporterName : clip(patient?.name, 80) || null,
      patient_sex: ['M', 'F', 'OTHER'].includes(patient?.sex) ? patient.sex : 'UNKNOWN',
      patient_age: age !== undefined && age >= 0 && age <= 120 ? Math.round(age) : null,
      nature: clip(nature, 500) || null,
      category,
      patient_status: PATIENT_STATUSES.includes(patientStatus) ? patientStatus : 'UNKNOWN',
      location_lat: hasCoords ? lat : null,
      location_lng: hasCoords ? lng : null,
      location_accuracy: hasCoords ? num(location.accuracy) ?? null : null,
      location_description: description || null,
      source: 'APP',
    }).select(INCIDENT_SELECT).single());
    const incident = toClient(row);
    io.to('responders').emit('incident:new', incident);
    res.status(201).json(incident);
  }));

  // This phone's own incident log
  router.get('/mine', wrap(async (req, res) => {
    const deviceId = req.get('x-device-id');
    if (!DEVICE_RE.test(deviceId || '')) return res.status(400).json({ error: 'Unknown device' });
    const rows = unwrap(await supabase.from('incidents').select('*').eq('device_id', deviceId).order('created_at', { ascending: false }).limit(100));
    res.json(rows.map(toClient));
  }));

  // ---- Staff dashboard: everything below needs a responder/admin login ----
  router.use(requireAuth);

  // Responders: all records with optional filters
  router.get('/', requireRole('responder', 'admin'), wrap(async (req, res) => {
    const { status, category, from, to } = req.query;
    let q = supabase.from('incidents').select(INCIDENT_SELECT).order('created_at', { ascending: false }).limit(500);
    if (STATUSES.includes(status)) q = q.eq('status', status);
    if (CATEGORIES.includes(category)) q = q.eq('category', category);
    if (from && !Number.isNaN(Date.parse(from))) q = q.gte('created_at', new Date(from).toISOString());
    if (to && !Number.isNaN(Date.parse(to))) q = q.lte('created_at', new Date(to).toISOString());
    res.json(unwrap(await q).map(toClient));
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9
  }));

  // Responders: update status / outcome / notes
  router.patch('/:id', requireRole('responder', 'admin'), wrap(async (req, res) => {
<<<<<<< HEAD
    const incident = await Incident.findById(req.params.id);
    if (!incident) return res.status(404).json({ error: 'Incident not found' });
    const { status, outcome, notes } = req.body || {};
    if (status) {
      incident.status = status;
      if (status !== 'PENDING' && !incident.acknowledgedAt) {
        incident.acknowledgedAt = new Date();
        incident.responseTimeSec = Math.round((incident.acknowledgedAt - incident.createdAt) / 1000);
        incident.handledBy = req.user._id;
      }
      if (status === 'RESOLVED') incident.resolvedAt = new Date();
    }
    if (outcome !== undefined) incident.outcome = outcome;
    if (notes !== undefined) incident.notes = notes;
    await incident.save();
    const full = await incident.populate([
      { path: 'reporter', select: 'name phone email' },
      { path: 'handledBy', select: 'name' },
    ]);
    io.to('responders').emit('incident:update', full);
    if (incident.reporter) io.to(`user:${full.reporter._id}`).emit('incident:update', full);
=======
    if (!UUID_RE.test(req.params.id)) return res.status(404).json({ error: 'Incident not found' });
    const current = unwrap(await supabase.from('incidents').select('*').eq('id', req.params.id).maybeSingle());
    if (!current) return res.status(404).json({ error: 'Incident not found' });

    const { status, outcome, notes } = req.body || {};
    if (status !== undefined && !STATUSES.includes(status)) return res.status(400).json({ error: 'Unknown status' });

    const now = new Date();
    const patch = { updated_at: now.toISOString() };
    if (status) {
      patch.status = status;
      if (status !== 'PENDING' && !current.acknowledged_at) {
        patch.acknowledged_at = now.toISOString();
        patch.response_time_sec = Math.round((now - new Date(current.created_at)) / 1000);
        patch.handled_by = req.user.id;
      }
      if (status === 'RESOLVED') patch.resolved_at = now.toISOString();
    }
    if (outcome !== undefined) patch.outcome = clip(outcome, 500) || null;
    if (notes !== undefined) patch.notes = clip(notes, 2000) || null;

    const row = unwrap(await supabase.from('incidents').update(patch).eq('id', current.id).select(INCIDENT_SELECT).single());
    const full = toClient(row);
    io.to('responders').emit('incident:update', full);
    if (row.device_id) io.to(`device:${row.device_id}`).emit('incident:update', full);
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9
    res.json(full);
  }));

  return router;
}
