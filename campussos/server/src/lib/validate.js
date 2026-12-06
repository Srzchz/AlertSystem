// Shared input checks for anonymous (no-login) SOS reports from the mobile app.

// Random id the phone generates once and keeps. It replaces the old account:
// it ties a phone to its own incident log and live status updates.
export const DEVICE_RE = /^[A-Za-z0-9-]{16,64}$/;

// Loose on purpose: accepts +63 917 123 4567, 0917-123-4567, (02) 8123 4567
export const PHONE_RE = /^\+?[\d\s\-()]{7,20}$/;

export const clip = (value, max) =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';
