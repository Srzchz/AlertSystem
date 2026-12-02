<<<<<<< HEAD
import mongoose from 'mongoose';

=======
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9
export const CATEGORIES = [
  'MEDICAL_EMERGENCY', 'INJURY', 'FAINTING', 'ALLERGIC_REACTION', 'MENTAL_HEALTH_CRISIS', 'OTHER',
];
export const PATIENT_STATUSES = [
  'CONSCIOUS_BREATHING', 'CONFUSED', 'UNCONSCIOUS', 'NOT_BREATHING', 'BLEEDING', 'IN_PAIN', 'UNKNOWN',
];
export const STATUSES = ['PENDING', 'ACKNOWLEDGED', 'EN_ROUTE', 'ON_SCENE', 'RESOLVED', 'CANCELLED'];

<<<<<<< HEAD
const incidentSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // empty for unmatched SMS
    forSelf: { type: Boolean, default: true }, // SOS as patient vs. SOS for others
    patient: {
      name: String,
      sex: { type: String, enum: ['M', 'F', 'OTHER', 'UNKNOWN'], default: 'UNKNOWN' },
      age: Number,
    },
    nature: { type: String, trim: true }, // nature of accident, free text
    category: { type: String, enum: CATEGORIES, required: true },
    patientStatus: { type: String, enum: PATIENT_STATUSES, default: 'UNKNOWN' },
    location: {
      lat: Number,
      lng: Number,
      accuracy: Number,
      description: String, // e.g. "Near gym entrance"
    },
    source: { type: String, enum: ['APP', 'SMS'], default: 'APP' },
    status: { type: String, enum: STATUSES, default: 'PENDING' },
    acknowledgedAt: Date,
    resolvedAt: Date,
    responseTimeSec: Number, // createdAt -> acknowledgedAt
    outcome: { type: String, trim: true },
    notes: { type: String, trim: true },
    handledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

incidentSchema.index({ createdAt: -1 });
incidentSchema.index({ reporter: 1, createdAt: -1 });

export default mongoose.model('Incident', incidentSchema);
=======
// Incident row plus the reporter's and responder's names (two links to the users table)
export const INCIDENT_SELECT =
  '*, reporter:users!reporter_id(name, phone, email), handler:users!handled_by(name)';

const n = (v) => v ?? undefined; // drop nulls so JSON looks the same as before the move to Supabase

// Postgres row (snake_case) -> the JSON shape the web dashboard and mobile app already use.
// device_id is deliberately left out: it works like a password for a phone's incident log.
export function toClient(r) {
  return {
    _id: r.id,
    reporter: r.reporter ? { _id: r.reporter_id, ...r.reporter } : undefined,
    reporterName: n(r.reporter_name),
    reporterPhone: n(r.reporter_phone),
    forSelf: r.for_self,
    patient: { name: n(r.patient_name), sex: r.patient_sex, age: n(r.patient_age) },
    nature: n(r.nature),
    category: r.category,
    patientStatus: r.patient_status,
    location: {
      lat: n(r.location_lat),
      lng: n(r.location_lng),
      accuracy: n(r.location_accuracy),
      description: n(r.location_description),
    },
    source: r.source,
    status: r.status,
    acknowledgedAt: n(r.acknowledged_at),
    resolvedAt: n(r.resolved_at),
    responseTimeSec: n(r.response_time_sec),
    outcome: n(r.outcome),
    notes: n(r.notes),
    handledBy: r.handler ? { _id: r.handled_by, name: r.handler.name } : undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9
