export const CATEGORY_LABELS = {
  FALL: 'Fall',
  SPRAIN: 'Sprain',
  BROKEN_BONE: 'Broken bone',
  DEEP_CUT: 'Deep cut',
  BURN: 'Burn',
  VEHICLE_ACCIDENT: 'Vehicle accident',
  DROWNING: 'Drowning',
  ALLERGIC_REACTION: 'Allergic reaction',
  FEVER: 'Fever',
  HEATSTROKE: 'Heatstroke',
  FAINTING: 'Fainting',
  SEIZURE: 'Seizure',
  MENTAL_HEALTH_CRISIS: 'Mental health crisis',
  MEDICAL_EMERGENCY: 'Other medical emergency',
  OTHER: 'Other',
  INJURY: 'Injury (older report)',
};
export const PATIENT_STATUS_LABELS = {
  CONSCIOUS_BREATHING: 'Conscious and breathing',
  CONFUSED: 'Confused',
  UNCONSCIOUS: 'Unconscious',
  NOT_BREATHING: 'Not breathing',
  BLEEDING: 'Bleeding',
  IN_PAIN: 'In pain',
  UNKNOWN: 'Unknown',
};
export const STATUS_LABELS = {
  PENDING: 'Waiting',
  ACKNOWLEDGED: 'Acknowledged',
  EN_ROUTE: 'On the way',
  ON_SCENE: 'On scene',
  RESOLVED: 'Resolved',
  CANCELLED: 'Cancelled',
};
export const fmtTime = (d) => (d ? new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '');
export const fmtDuration = (sec) => (sec == null ? '-' : sec < 60 ? `${sec}s` : `${Math.floor(sec / 60)}m ${sec % 60}s`);
export const timeAgo = (d) => {
  if (!d) return '';
  const s = Math.max(0, Math.floor((Date.now() - new Date(d)) / 1000));
  if (s < 60) return 'Just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return fmtTime(d);
};

// Reports from the mobile app carry reporterName/reporterPhone. Older ones may still point at a user account.
export const reporterOf = (i) => ({
  name: i.reporterName || i.reporter?.name || '',
  phone: i.reporterPhone || i.reporter?.phone || '',
});
