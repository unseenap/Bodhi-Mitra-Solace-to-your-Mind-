// src/config/socket.js
import { Server } from 'socket.io';

let io;

export const initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL, // http://localhost:3000
      methods: ['GET', 'POST'],
      credentials: true
    },
    transports: ['websocket']
  });

  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);
    
    // Handle user joining their room
    socket.on('join-user-room', (user) => {
      if (user && user.id && user.role) {
        const roomName = `${user.role}_${user.id}`;
        socket.join(roomName);
        console.log(`User ${user.id} joined room ${roomName}`);
        
        // Send confirmation back to client
        socket.emit('room-joined', { room: roomName, success: true });
      }
    });

    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id);
    });
  });
};

export const getIO = () => io;