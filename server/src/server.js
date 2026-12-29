import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import { setIO } from './socket.js';
import cors from 'cors';
import { requireEnv } from './config/env.js';
import { connectDB } from './config/db.js';
import { Trip } from './models/Trip.js';
import { findSignedIn } from './services/signInService.js';
import { isLinkOpen } from './services/liveLinkService.js';
import { seedDemoUsers, seedInitialIncidents } from './config/seedData.js';
import authRoutes from './routes/authRoutes.js';
import tripRoutes from './routes/tripRoutes.js';
import incidentRoutes from './routes/incidentRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import { startHeartbeatMonitor } from './services/heartbeatService.js';
import { startRouteDeviationMonitor } from './services/routeMonitorService.js';
import { startPrivacyCron } from './services/privacyCron.js';
import { corsOptions } from './config/origins.js';
import { errorHandler, notFoundHandler, protectiveHeaders } from './middleware/errorMiddleware.js';

import emergencyRoutes from './routes/emergencyRoutes.js';
import safetyZoneRoutes from './routes/safetyZoneRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import geocodeRoutes from './routes/geocodeRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import guardianRoutes from './routes/guardianRoutes.js';

requireEnv('MONGO_URI', 'JWT_SECRET');

const app = express();
const server = http.createServer(app);

// Socket.io initialization with CORS
const io = new Server(server, {
  cors: corsOptions,
});

// Make the Socket.io instance reachable from controllers (req.app.get('io')) so the
// shared emergency-escalation pathway can broadcast without a circular import.
app.set('io', io);
setIO(io);
app.use(protectiveHeaders);
app.use(cors(corsOptions));
// Only photos and sound are large.
app.use(['/api/upload', '/api/emergency', '/api/trips/:id/evidence'], express.json({ limit: '15mb' }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ limit: '1mb', extended: true }));

// Database Connection & Initial Seeding
connectDB().then(async () => {
  const seedEnabled = process.env.SEED_DB === 'true';
  if (seedEnabled) {
    await seedDemoUsers();
    await seedInitialIncidents();
    console.log('[Database Seed] Completed');
  }
});

// API Endpoints
app.use('/api/auth', authRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/incidents', incidentRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/emergency', emergencyRoutes);
app.use('/api/safety-zones', safetyZoneRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/geocode', geocodeRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/guardians', guardianRoutes);

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ONLINE',
    system: 'PATHPROHORI Hyperlocal Transit Ecosystem',
    time: new Date(),
  });
});

// Error Handling Middlewares
app.use(notFoundHandler);
app.use(errorHandler);

// Real-Time Socket.io Connection Handlers
io.on('connection', (socket) => {
  console.log(`[Socket.io] Client connected: ${socket.id}`);

  // Join personal user room
  // The token proves who is asking. A bare user id would let anyone read that person's alerts.
  const leaveUserRoom = () => {
    socket.data.roomTurn = (socket.data.roomTurn || 0) + 1;
    if (socket.data.userRoom) socket.leave(socket.data.userRoom);
    socket.data.userRoom = null;
  };
  socket.on('JOIN_USER_ROOM', async (token) => {
    leaveUserRoom();
    const turn = socket.data.roomTurn;
    try {
      const user = typeof token === 'string' ? await findSignedIn(token) : null;
      // Somebody signed out or in on this phone in the meantime.
      if (!user || turn !== socket.data.roomTurn) return;
      socket.data.userRoom = `user_${user._id}`;
      socket.join(socket.data.userRoom);
    } catch (error) {
      console.error('[Socket.io] Could not join a user room:', error.message);
    }
  });
  socket.on('LEAVE_USER_ROOM', leaveUserRoom);

  // Join public guardian live tracking room
  // The link's token is the key. A trip id alone would let anyone who has seen it follow the person.
  socket.on('JOIN_PUBLIC_TRACKING', async (token) => {
    if (typeof token !== 'string' || !token) return;
    try {
      const trip = await Trip.findOne({ trackingToken: token })
        .select('status trackingActive trackingExpiresAt')
        .lean();
      if (trip && isLinkOpen(trip)) socket.join(`track_${trip._id}`);
    } catch (error) {
      console.error('[Socket.io] Could not join live tracking:', error.message);
    }
  });

  socket.on('disconnect', () => {
    console.log(
      `[Socket.io] Client disconnected: ${socket.id}`
    );
  });
});

// Start Background Services
startHeartbeatMonitor(io);
startRouteDeviationMonitor(io);
startPrivacyCron();

const PORT = process.env.PORT || 5000;

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`[Server Error] Port ${PORT} is already in use by another process.`);
    console.error(`[Fix] Kill existing Node process on port ${PORT} or change PORT in server/.env`);
    process.exit(1);
  } else {
    console.error('[Server Error]', error);
  }
});

// Process-level unhandled rejection/exception guards to prevent abrupt connection resets
process.on('unhandledRejection', (reason, promise) => {
  console.error('[Process Warning: Unhandled Rejection]', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[Process Warning: Uncaught Exception]', err);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`==================================================`);
  console.log(`  PATHPROHORI Server Running on Port ${PORT}      `);
  console.log(`  MERN Stack Infrastructure & Enterprise MVC      `);
  console.log(`==================================================`);
});
