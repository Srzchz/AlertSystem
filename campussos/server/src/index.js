import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
<<<<<<< HEAD
import mongoose from 'mongoose';
=======
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import authRoutes from './routes/auth.js';
import incidentRoutes from './routes/incidents.js';
import smsRoutes from './routes/sms.js';
<<<<<<< HEAD
=======
import firstAidRoutes from './routes/firstAid.js';
import { DEVICE_RE } from './lib/validate.js';
import { supabase } from './db.js';
import { INCIDENT_SELECT } from './models/Incident.js';
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9

const app = express();
const server = http.createServer(app);
const origin = process.env.CLIENT_ORIGIN?.split(',') || '*';
const io = new Server(server, { cors: { origin } });

app.use(cors({ origin }));
<<<<<<< HEAD
app.use(express.json());
=======
app.use(express.json({ limit: '20kb' }));
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/incidents', incidentRoutes(io));
app.use('/api/sms', smsRoutes(io));
<<<<<<< HEAD
=======
app.use('/api/first-aid', firstAidRoutes());
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9

// Express 4 does not catch async errors by itself, so keep a last-resort handler
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});
process.on('unhandledRejection', (e) => console.error('Unhandled rejection:', e));

<<<<<<< HEAD
// Socket auth: responders join the "responders" room, users join their own room
io.use((socket, next) => {
  try {
    const payload = jwt.verify(socket.handshake.auth?.token, process.env.JWT_SECRET);
    socket.data.user = payload;
    next();
  } catch {
    next(new Error('unauthorized'));
  }
});
io.on('connection', (socket) => {
  const { id, role } = socket.data.user;
  if (role === 'responder' || role === 'admin') socket.join('responders');
  socket.join(`user:${id}`);
});

const port = process.env.PORT || 4000;
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => server.listen(port, () => console.log(`CampusSOS server on :${port}`)))
  .catch((e) => {
    console.error('MongoDB connection failed:', e.message);
    process.exit(1);
  });
=======
// Socket auth: staff connect with their login token and join "responders".
// Phones connect with their device id and only hear about their own incidents.
io.use((socket, next) => {
  const { token, deviceId } = socket.handshake.auth || {};
  if (token) {
    try {
      socket.data.user = jwt.verify(token, process.env.JWT_SECRET);
      return next();
    } catch {
      return next(new Error('unauthorized'));
    }
  }
  if (DEVICE_RE.test(deviceId || '')) {
    socket.data.deviceId = deviceId;
    return next();
  }
  next(new Error('unauthorized'));
});
io.on('connection', (socket) => {
  const { user, deviceId } = socket.data;
  if (user && (user.role === 'responder' || user.role === 'admin')) socket.join('responders');
  if (deviceId) socket.join(`device:${deviceId}`);
});

const port = process.env.PORT || 4000;
// Check the database is reachable (and the schema was created) before accepting traffic
const { error: dbError } = await supabase.from('incidents').select(INCIDENT_SELECT).limit(1);
if (dbError) {
  console.error('Supabase connection failed:', dbError.message);
  console.error('Check SUPABASE_URL / SUPABASE_SECRET_KEY in server/.env and that supabase/schema.sql was run.');
  process.exit(1);
}
server.listen(port, () => console.log(`CampusSOS server on :${port} (Supabase connected)`));
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9
