import { Router } from 'express';
<<<<<<< HEAD
import Incident, { CATEGORIES, PATIENT_STATUSES } from '../models/Incident.js';
import User from '../models/User.js';
=======
import { supabase, unwrap } from '../db.js';
import { CATEGORIES, PATIENT_STATUSES, INCIDENT_SELECT, toClient } from '../models/Incident.js';
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9

// Expected message: SOS|CATEGORY|PATIENT_STATUS|SEX|AGE|lat,lng|note
export function parseSosSms(text = '') {
  const [prefix, category, patientStatus, sex, age, coords, ...note] = text.trim().split('|');
  if ((prefix || '').toUpperCase() !== 'SOS') return null;
  const [lat, lng] = (coords || '').split(',').map(Number);
  return {
    category: CATEGORIES.includes(category) ? category : 'OTHER',
    patientStatus: PATIENT_STATUSES.includes(patientStatus) ? patientStatus : 'UNKNOWN',
    sex: ['M', 'F', 'OTHER'].includes(sex) ? sex : 'UNKNOWN',
    age: Number(age) || undefined,
    lat: Number.isFinite(lat) ? lat : undefined,
    lng: Number.isFinite(lng) ? lng : undefined,
    note: note.join('|'),
  };
}

export default function smsRoutes(io) {
  const router = Router();

  // Point your SMS provider's incoming-message webhook here.
  router.post('/inbound', async (req, res, next) => {
    try {
<<<<<<< HEAD
      if (req.headers['x-webhook-secret'] !== process.env.SMS_WEBHOOK_SECRET)
=======
      const secret = process.env.SMS_WEBHOOK_SECRET;
      if (!secret || req.headers['x-webhook-secret'] !== secret)
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9
        return res.status(401).json({ error: 'Bad secret' });
      const { from, message } = req.body || {};
      const sos = parseSosSms(message);
      if (!sos) return res.status(400).json({ error: 'Not an SOS message' });

<<<<<<< HEAD
      const reporter = from ? await User.findOne({ phone: from }) : null;
      const incident = await Incident.create({
        reporter: reporter?._id,
        patient: { sex: sos.sex, age: sos.age },
        category: sos.category,
        patientStatus: sos.patientStatus,
        location: { lat: sos.lat, lng: sos.lng, description: sos.note || `SMS from ${from || 'unknown number'}` },
        source: 'SMS',
      });
      const full = await incident.populate('reporter', 'name phone email');
      io.to('responders').emit('incident:new', full);
      res.status(201).json({ ok: true, id: incident._id });
=======
      const row = unwrap(await supabase.from('incidents').insert({
        reporter_phone: from || null,
        patient_sex: sos.sex,
        patient_age: sos.age ?? null,
        category: sos.category,
        patient_status: sos.patientStatus,
        location_lat: sos.lat ?? null,
        location_lng: sos.lng ?? null,
        location_description: sos.note || `SMS from ${from || 'unknown number'}`,
        source: 'SMS',
      }).select(INCIDENT_SELECT).single());
      io.to('responders').emit('incident:new', toClient(row));
      res.status(201).json({ ok: true, id: row.id });
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9
    } catch (e) { next(e); }
  });

  return router;
}
