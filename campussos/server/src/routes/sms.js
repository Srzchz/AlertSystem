import { Router } from 'express';
import { supabase, unwrap } from '../db.js';
import { CATEGORIES, PATIENT_STATUSES, INCIDENT_SELECT, toClient } from '../models/Incident.js';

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
      const secret = process.env.SMS_WEBHOOK_SECRET;
      if (!secret || req.headers['x-webhook-secret'] !== secret)
        return res.status(401).json({ error: 'Bad secret' });
      const { from, message } = req.body || {};
      const sos = parseSosSms(message);
      if (!sos) return res.status(400).json({ error: 'Not an SOS message' });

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
    } catch (e) { next(e); }
  });

  return router;
}
