import 'dotenv/config';
<<<<<<< HEAD
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './models/User.js';

await mongoose.connect(process.env.MONGODB_URI);
const email = process.env.SEED_RESPONDER_EMAIL;
if (await User.findOne({ email })) {
  console.log('Responder already exists:', email);
} else {
  await User.create({
    name: 'Infirmary Nurse',
    email,
    role: 'responder',
    password: await bcrypt.hash(process.env.SEED_RESPONDER_PASSWORD, 10),
  });
  console.log('Created responder:', email);
}
await mongoose.disconnect();
=======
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
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9
