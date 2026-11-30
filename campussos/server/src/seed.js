import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { supabase, unwrap } from './db.js';

// Creates the first staff (responder) account for the web dashboard
const email = (process.env.SEED_RESPONDER_EMAIL || '').trim().toLowerCase();
const password = process.env.SEED_RESPONDER_PASSWORD;
if (!email || !password) {
  console.error('Set SEED_RESPONDER_EMAIL and SEED_RESPONDER_PASSWORD in server/.env first');
  process.exit(1);
}

const existing = unwrap(await supabase.from('users').select('id').eq('email', email).maybeSingle());
if (existing) {
  console.log('Responder already exists:', email);
} else {
  unwrap(await supabase.from('users').insert({
    name: 'Infirmary Nurse',
    email,
    role: 'responder',
    password_hash: await bcrypt.hash(password, 10),
  }));
  console.log('Created responder:', email);
}
