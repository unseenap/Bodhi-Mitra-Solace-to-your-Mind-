// src/index.js
import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser'; // Add this

import connectDB from './config/database.js';
import { initializeSocket, getIO } from './config/socket.js';

// Routes
import authRoutes from './routes/authRoutes.js';
import emergencyRoutes from './routes/emergencyRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

const app = express();
const server = http.createServer(app);

connectDB();
initializeSocket(server);

// Middleware
app.use(cookieParser()); // Parse cookies
app.use(cors({
  origin: process.env.CLIENT_URL, // http://localhost:3000
  credentials: true
}));
app.use(helmet());
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));

// Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/emergencies', emergencyRoutes);
app.use('/api/v1/chats', chatRoutes);
app.use('/api/v1/admin', adminRoutes);

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 8000;
server.listen(PORT, () => {
  console.log(`✅ Server running on port http://localhost:${PORT}`);
  console.log(`🌍 Client URL: ${process.env.CLIENT_URL}`);
  console.log(`🗄️  Database connected`);
  console.log(`Socket.io initialized`);
});