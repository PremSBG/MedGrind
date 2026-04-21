# MedGrind v2

A community-driven medical MCQ platform for medical students — built with React, Node.js, MongoDB Atlas, and Firebase Authentication.

## Features

- **Firebase Auth** — Email/password and Google OAuth sign-in
- **Inline Question Feed** — Browse, filter, and answer questions directly on the feed (no click-to-visit)
- **Discussion System** — Per-question comment threads for community discussion
- **Admin Panel** — Full question, user, and scoring management for admins
- **Score Document** — Transparent, publicly visible scoring rules (editable by admin)
- **Gamification** — Points, daily streaks, leaderboard, challenge system
- **Theme Switcher** — Light, Dark, and Sepia themes
- **Multi-environment** — Dev, Test, Prod configs with Docker support

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, React Router v7 |
| Auth | Firebase Authentication (Email + Google) |
| Backend | Node.js, Express 5, layered architecture |
| Database | MongoDB Atlas, Mongoose 8 |
| Container | Docker, Docker Compose |
| Deploy | Vercel (client), Render (server), MongoDB Atlas |

## Quick Start (Local with Docker)

```bash
# 1. Clone and install
git clone <repo>
make install

# 2. Set up environment files
cp server/.env.example server/.env.dev
cp client/.env.example client/.env.dev
# Fill in your Firebase credentials and MongoDB URI

# 3. Start everything
make dev
# Client: http://localhost:5173
# Server: http://localhost:5000
# MongoDB: localhost:27017
```

## Local Start (Without Docker)

```bash
# Terminal 1 - Server
make server-watch

# Terminal 2 - Client
make client-local
```

## Environment Setup

### Firebase Setup
1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create a project → Enable Authentication → Enable Email/Password and Google providers
3. **Client**: Project Settings → General → Your apps → Web app → copy config to `client/.env.dev`
4. **Server**: Project Settings → Service Accounts → Generate new private key → fill values into `server/.env.dev`

### MongoDB Atlas
1. Create a free cluster at [MongoDB Atlas](https://cloud.mongodb.com)
2. Create a database user and get your connection string
3. Add to `MONGODB_URI` in `server/.env.dev`

## Project Structure

```
medgrind/
├── client/               # React SPA
│   ├── src/
│   │   ├── api/          # axios instance with Firebase token injection
│   │   ├── components/   # Navbar, QuestionCard, CommentSection, etc.
│   │   ├── config/       # Firebase init, constants
│   │   ├── context/      # AuthContext (Firebase), ThemeContext
│   │   └── pages/        # All page components
│   ├── Dockerfile
│   └── nginx.conf
├── server/               # Express API
│   ├── src/
│   │   ├── config/       # Multi-env config, Firebase Admin SDK
│   │   ├── controllers/
│   │   ├── middleware/   # Firebase auth, adminOnly, rateLimiter, errorHandler
│   │   ├── models/       # User, Question, Answer, Comment, ScoreConfig
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/        # pointsEngine, AppError
│   └── Dockerfile
├── .kiro/                # Design specs and requirements
├── docker-compose.yml    # Dev stack
├── docker-compose.test.yml
└── Makefile              # Environment shortcuts
```

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for full step-by-step guide.

## Make Commands

```bash
make dev            # Start full dev stack (Docker)
make dev-down       # Stop dev stack
make test           # Run test stack
make server-watch   # Server with hot reload (no Docker)
make client-local   # Client dev server (no Docker)
make run-tests      # Run Jest tests
make logs           # Tail all logs
make clean          # Full cleanup
make install        # npm install for server + client
```
