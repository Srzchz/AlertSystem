import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import authRoutes from './routes/auth.js';
import incidentRoutes from './routes/incidents.js';
import smsRoutes from './routes/sms.js';
import firstAidRoutes from './routes/firstAid.js';
import { logProviders } from './lib/aiProviders.js';
import { DEVICE_RE } from './lib/validate.js';
import { supabase } from './db.js';
import { INCIDENT_SELECT } from './models/Incident.js';

const app = express();
const server = http.createServer(app);
const origin = process.env.CLIENT_ORIGIN?.split(',') || '*';
const io = new Server(server, { cors: { origin } });

app.use(cors({ origin }));
app.use(express.json({ limit: '20kb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/incidents', incidentRoutes(io));
app.use('/api/sms', smsRoutes(io));
app.use('/api/first-aid', firstAidRoutes());

// Express 4 does not catch async errors by itself, so keep a last-resort handler
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});
process.on('unhandledRejection', (e) => console.error('Unhandled rejection:', e));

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
server.listen(port, () => {
  console.log(`CampusSOS server on :${port} (Supabase connected)`);
  logProviders();
});
