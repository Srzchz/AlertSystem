import { createClient } from '@supabase/supabase-js';

// Server-only key: it bypasses Row Level Security. Never put it in the mobile app or the web dashboard.
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY; // legacy name still works

if (!url || !key) {
  console.error('Missing SUPABASE_URL or SUPABASE_SECRET_KEY in server/.env (see .env.example)');
  process.exit(1);
}

export const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

// Supabase returns { data, error } instead of throwing. This unwraps it so route code stays short.
export function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}
