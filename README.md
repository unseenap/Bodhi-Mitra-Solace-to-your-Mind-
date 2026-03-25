# 🧘 Bodhi-Mitra — Solace to Your Mind

<p align="center">
  <b>Real-time mental health support platform for university students</b><br/>
  ⚡ Instant help • 🔒 Anonymous • 💬 Real-time support
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Status-Active-success?style=for-the-badge"/>
  <img src="https://img.shields.io/badge/Built%20With-MERN-blue?style=for-the-badge"/>
  <img src="https://img.shields.io/badge/Focus-Mental%20Health-important?style=for-the-badge"/>
</p>

---

## 🌐 Live Demo

🚀 *Coming Soon*

<!-- Add your deployed link here -->

---

## 📸 Preview

<!-- ADD SCREENSHOTS HERE -->

<p align="center">
  <img src="https://via.placeholder.com/800x400?text=App+Screenshot+1" width="80%"/>
</p>

---

## 💡 Problem It Solves

Students often hesitate to seek help due to:

* ❌ Social stigma
* ❌ Delayed access to psychologists
* ❌ Lack of anonymity

👉 **Bodhi-Mitra solves this by enabling instant, anonymous mental health support.**

---

## ✨ Key Features

* 🚨 **Emergency SOS** — connect instantly with available psychologists
* 💬 **Real-time Chat** — powered by Socket.io
* 😰 **Mood Check-in** — emotional context before sessions
* 🛡️ **Crisis Detection** — intelligent keyword-based alerts
* 🧘 **Self-help Toolkit** — breathing + grounding techniques
* 📝 **Session Notes** — private for psychologists
* ⭐ **Feedback System** — improve service quality
* 🔒 **Full Anonymity** — protects student identity
* 👨‍💼 **Admin Dashboard** — full system control

---

## 🏗️ Architecture

```text
Client (React)  →  Express API  →  MongoDB
                     ↓
                 Socket.io
               (Real-time layer)
```

---

## 🛠️ Tech Stack

| Category | Technology         |
| -------- | ------------------ |
| Frontend | React, TailwindCSS |
| Backend  | Node.js, Express   |
| Database | MongoDB Atlas      |
| Realtime | Socket.io          |
| Auth     | JWT + OTP          |

---

## 👥 User Roles

| Role               | Capabilities                   |
| ------------------ | ------------------------------ |
| 🎓 Student         | SOS, chat, mood tracking       |
| 🧑‍⚕️ Psychologist | session handling, crisis tools |
| 🛠 Admin           | user management, moderation    |

---

## 🚀 Getting Started

```bash
# Clone repo
git clone https://github.com/your-username/bodhi-mitra

# Backend
cd Backend
npm install
npm start

# Frontend
cd bodhi-mitra-frontend
npm install
npm start
```

---

## 🔐 Environment Variables

```env
MONGO_URI=your_mongodb_uri
JWT_SECRET=your_secret
EMAIL_USER=your_email
EMAIL_PASS=your_password
```

---

## 📁 Project Structure

```
Backend/
Frontend/
├── student/
├── psychologist/
├── admin/
```

---

## 🎯 Future Improvements

* 📱 Mobile App (React Native / Flutter)
* 🤖 AI-based emotion detection
* 📊 Analytics dashboard
* 🌍 Multi-university support

---

## 🙌 Acknowledgment

Built as a **student wellness initiative** for
🎓 Gautam Buddha University

---

## 💬 Quote

> *"You're not alone. Help is just one tap away."*
