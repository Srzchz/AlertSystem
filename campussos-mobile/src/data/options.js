// "What happened?" choices shown on the SOS form
export const CATEGORIES = [
  { value: 'FALL', label: 'Fall' },
  { value: 'SPRAIN', label: 'Sprain' },
  { value: 'BROKEN_BONE', label: 'Broken bone' },
  { value: 'DEEP_CUT', label: 'Deep cut' },
  { value: 'BURN', label: 'Burn' },
  { value: 'VEHICLE_ACCIDENT', label: 'Vehicle accident' },
  { value: 'DROWNING', label: 'Drowning' },
  { value: 'ALLERGIC_REACTION', label: 'Allergic reaction' },
  { value: 'FEVER', label: 'Fever' },
  { value: 'HEATSTROKE', label: 'Heatstroke' },
  { value: 'FAINTING', label: 'Fainting' },
  { value: 'SEIZURE', label: 'Seizure' },
  { value: 'MENTAL_HEALTH_CRISIS', label: 'Mental health crisis' },
  { value: 'MEDICAL_EMERGENCY', label: 'Other medical emergency' },
  { value: 'OTHER', label: 'Other' },
];
// Older reports (from before the specific types) can still show up in the log
export const ALL_CATEGORIES = [...CATEGORIES, { value: 'INJURY', label: 'Injury' }];
export const PATIENT_STATUSES = [
  { value: 'CONSCIOUS_BREATHING', label: 'Conscious and breathing' },
  { value: 'CONFUSED', label: 'Confused' },
  { value: 'UNCONSCIOUS', label: 'Unconscious' },
  { value: 'NOT_BREATHING', label: 'Not breathing' },
  { value: 'BLEEDING', label: 'Bleeding' },
  { value: 'IN_PAIN', label: 'In pain' },
  { value: 'UNKNOWN', label: 'Not sure' },
];
export const SEXES = [
  { value: 'M', label: 'Male' }, { value: 'F', label: 'Female' },
  { value: 'OTHER', label: 'Other' }, { value: 'UNKNOWN', label: 'Not sure' },
];
export const STATUS_LABELS = {
  PENDING: 'Waiting', ACKNOWLEDGED: 'Acknowledged', EN_ROUTE: 'On the way',
  ON_SCENE: 'On scene', RESOLVED: 'Resolved', CANCELLED: 'Cancelled',
};
export const labelOf = (list, value) => list.find((o) => o.value === value)?.label || value;

export const CATEGORY_ICONS = {
  FALL: 'trending-down', SPRAIN: 'footsteps', BROKEN_BONE: 'body', DEEP_CUT: 'bandage', BURN: 'flame',
  VEHICLE_ACCIDENT: 'car', DROWNING: 'water', ALLERGIC_REACTION: 'warning', FEVER: 'thermometer',
  HEATSTROKE: 'sunny', FAINTING: 'pulse', SEIZURE: 'flash', MENTAL_HEALTH_CRISIS: 'heart',
  MEDICAL_EMERGENCY: 'medkit', OTHER: 'ellipsis-horizontal', INJURY: 'bandage',
};
export const CRITICAL_STATUSES = ['UNCONSCIOUS', 'NOT_BREATHING', 'BLEEDING'];
