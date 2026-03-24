Bodhi-Mitra - Technical Overview

What is Bodhi-Mitra?

Bodhi-Mitra is a complete mental health support platform for Gautam Buddha University students. It provides immediate, anonymous, and confidential access to certified psychologists through:

- **Emergency Help** - One-tap emergency requests sent to all available psychologists
- **Anonymous Chat** - Real-time text chat with assigned psychologists
- **Video Calls** - One-on-one video consultations
- **Voice Calls** - Audio-only consultations

All features are fully implemented and operational.

## Tech Stack

### Frontend
- **React 19** - Modern UI framework
- **Socket.io-client** - Real-time communication
- **Tailwind CSS** - Styling
- **Lucide React** - Icons

### Backend
- **Node.js + Express** - RESTful API server
- **Socket.io** - Real-time WebSocket server
- **MongoDB Atlas** - Cloud database
- **Mongoose** - MongoDB ODM
- **JWT** - Authentication
- **bcryptjs** - Password hashing

### Key Features Implemented
- Student registration with OTP verification
- Psychologist/Admin login
- Emergency request system with real-time notifications
- Real-time chat between students and psychologists
- Video call functionality (WebRTC)
- Voice call functionality
- Role-based access (Student, Psychologist, Admin)
- End-to-end encrypted communications
- 24/7 availability

## Architecture

```
Client (React) ↔ Socket.io ↔ Backend (Node.js) ↔ MongoDB Atlas
```

## Security
- JWT authentication with HTTP-only cookies
- Password hashing with bcrypt
- Role-based access control
- Rate limiting and security headers
- TLS/SSL encryption

## Current Status
✅ Fully functional with all planned features implemented
