import jwt from 'jsonwebtoken';
<<<<<<< HEAD
import User from '../models/User.js';

export const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
=======
import { supabase } from '../db.js';

export const signToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Not logged in' });
    const payload = jwt.verify(token, process.env.JWT_SECRET);
<<<<<<< HEAD
    const user = await User.findById(payload.id);
=======
    const { data: user } = await supabase.from('users').select('id, name, email, phone, role, active').eq('id', payload.id).maybeSingle();
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9
    if (!user || !user.active) return res.status(401).json({ error: 'Account unavailable' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'Session expired. Please log in again.' });
  }
}

export const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Not allowed' });
