import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { supabase, unwrap } from '../db.js';
import { signToken, requireAuth } from '../middleware/auth.js';

const router = Router();
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role });

// Staff accounts (responder/admin) come from the seed script. The mobile app has no accounts any more.
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const user = unwrap(await supabase.from('users').select('*').eq('email', String(email || '').trim().toLowerCase()).maybeSingle());
    if (!user || !user.active || !(await bcrypt.compare(password || '', user.password_hash)))
      return res.status(401).json({ error: 'Wrong email or password' });
    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (e) { next(e); }
});

router.get('/me', requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

export default router;
