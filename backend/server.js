import 'dotenv/config';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { Server } from 'socket.io';
import { connectDatabase } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import conversationRoutes from './routes/conversationRoutes.js';
import fileRoutes from './routes/fileRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import userRoutes from './routes/userRoutes.js';
import { configureSocket } from './socket/index.js';
import { isTrustedOrigin } from './utils/trustedOrigin.js';

const app = express();
if (process.env.RENDER === 'true') app.set('trust proxy', 1);
const server = http.createServer(app);
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map(origin => origin.trim());
const isAllowedOrigin = origin => isTrustedOrigin(origin, allowedOrigins);
const io = new Server(server, {
  cors: { origin: allowedOrigins, credentials: true },
  allowRequest: (request, callback) => callback(null, isAllowedOrigin(request.headers.origin)),
  maxHttpBufferSize: 1e6
});

app.set('io', io);
app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use('/api', (req, res, next) => {
  if (!isAllowedOrigin(req.get('origin'))) {
    return res.status(403).json({ message: 'Request origin is not allowed.' });
  }
  next();
});
app.use(express.json({ limit: '64kb' }));
app.use(cookieParser());
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 600, standardHeaders: 'draft-7', legacyHeaders: false }));
app.get('/api/health', (req, res) => res.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' }));
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/files', fileRoutes);

const frontendDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../frontend/dist');
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(frontendDirectory));
  app.get('*', (req, res, next) => req.path.startsWith('/api') ? next() : res.sendFile(path.join(frontendDirectory, 'index.html')));
}

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.name === 'MulterError') return res.status(400).json({ message: error.code === 'LIMIT_FILE_SIZE' ? 'File is too large.' : 'Upload could not be processed.' });
  const invalidMongoInput = error instanceof mongoose.Error.CastError || error instanceof mongoose.Error.ValidationError;
  const status = Number.isInteger(error.status) ? error.status : invalidMongoInput ? 400 : 500;
  if (status >= 500) console.error(error);
  res.status(status).json({ message: status >= 500 ? 'Something went wrong. Please try again.' : error.message });
});

configureSocket(io);

const port = Number(process.env.PORT) || 5000;
if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'replace-with-a-long-random-secret') {
  console.error('Server startup failed: JWT_SECRET must be set to a strong, unique value.');
  process.exitCode = 1;
} else {
  try {
    await connectDatabase();
    server.listen(port, () => console.log(`Loop Talk server listening on port ${port}`));
  } catch (error) {
    console.error('Server startup failed:', error.message);
    process.exitCode = 1;
  }
}

export { app, io, server };
