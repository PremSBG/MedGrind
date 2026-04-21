# Design Document: MedGrind v2

## Overview

MedGrind v2 is a community-driven medical MCQ platform rebuilt with Firebase Authentication, an admin management layer, per-question discussion threads, dynamic score configuration, multi-environment Docker support, and theme switching. It retains the full gamification system (points, streaks, leaderboard, challenges) from v1 while significantly expanding the feature set.

## Architecture

### System Diagram

```
┌─────────────────────────────────┐     ┌─────────────────────────────────┐
│  Client (Vercel)                │     │  Server (Render)                │
│  React 18 + Vite + Tailwind     │     │  Node.js + Express 5            │
│                                 │     │                                  │
│  AuthContext (Firebase SDK)     │────►│  Firebase Admin SDK             │
│  ThemeContext (light/dark/sepia)│     │  (verifyIdToken)                │
│  QuestionCard (inline feed)     │     │                                  │
│  CommentSection                 │     │  Routes → Controllers →         │
│  AdminPage (3 tabs)             │     │  Services → Repositories →      │
│  ScorePage (public doc)         │     │  Models                         │
└─────────────────────────────────┘     └────────────┬────────────────────┘
                                                     │
                                        ┌────────────▼────────────────────┐
                                        │  MongoDB Atlas                  │
                                        │  User, Question, Answer,        │
                                        │  Comment, ScoreConfig           │
                                        └─────────────────────────────────┘
```

### Key Design Decisions

1. **Firebase Auth replaces JWT + bcrypt**: Firebase handles credential storage, password reset, OAuth, and token refresh. The backend verifies Firebase ID tokens via Admin SDK — no password ever touches our server.

2. **Profile setup flow**: After Firebase sign-in, the client calls `POST /api/auth/check-profile`. If profile doesn't exist yet (new user), the client shows a SetupProfile page, then calls `POST /api/auth/register` to save name/college/year. Subsequent auth middleware looks up the user by `firebaseUid`.

3. **Admin role stored in DB**: The `role` field on the User model (`user` | `admin`) gates access. The `adminOnly` middleware checks `req.user.role`. First admin must be set manually in the DB (see DEPLOYMENT.md).

4. **Dynamic ScoreConfig**: Point values are stored in a singleton MongoDB document (`ScoreConfig`). Admins can edit them via the Admin Panel. The `pointsEngine` fetches live values from DB (with a fallback to hardcoded constants if DB is unreachable).

5. **Inline feed**: The `QuestionFeedPage` renders `QuestionCard` components directly — no navigation to a detail page required. Each card contains options, answer submission, voting, explanation, and a collapsible comment thread.

6. **Comments as separate collection**: Comments are a top-level `Comment` collection (not embedded in Question) to allow independent pagination and deletion without touching the parent document.

7. **Multi-env config**: The server config loader reads `.env.dev`, `.env.test`, or `.env.prod` based on `NODE_ENV`. Docker Compose files wire the correct env file per environment.

8. **Themes via CSS custom properties**: Three themes (light, dark, sepia) are implemented as CSS variable sets toggled by `data-theme` attribute on `<html>`. The `ThemeContext` persists the choice to `localStorage`.

## Data Models

### User (updated)
```js
{
  firebaseUid: String,   // unique, replaces password
  name: String,
  email: String,
  collegeName: String,
  currentYear: Number,   // 1-6
  bio: String,
  avatarUrl: String,     // from Google OAuth or empty
  role: 'user' | 'admin',
  isBlocked: Boolean,
  blockedReason: String,
  points: Number,
  questionsAdded: Number,
  questionsAnswered: Number,
  correctAnswers: Number,
  streak: Number,
  lastActiveDate: Date,
  createdAt, updatedAt
}
```

### Comment (new)
```js
{
  question: ObjectId,    // ref Question
  author: ObjectId,      // ref User
  text: String,          // max 1000 chars
  isDeleted: Boolean,    // soft delete
  createdAt, updatedAt
}
```

### ScoreConfig (new)
```js
{
  singleton: 'default',  // enforces single document
  points: {
    CORRECT_ANSWER: Number,
    ADD_QUESTION: Number,
    // ... all 11 action keys
  },
  descriptions: {
    // human-readable description per key
  },
  lastUpdatedBy: ObjectId,
  createdAt, updatedAt
}
```

## Auth Flow

```
User clicks "Sign in with Google"
  → Firebase SDK handles OAuth popup
  → onAuthStateChanged fires with Firebase user
  → Client calls GET /api/auth/me (with Firebase ID token as Bearer)
  → Server: verifyIdToken(token) → find User by firebaseUid
  → If found: return user → isAuthenticated = true
  → If not found (new user): profileComplete = false → redirect to /setup-profile
  → User fills name/college/year → POST /api/auth/register
  → Server creates User document → return user
  → isAuthenticated = true, redirect to /questions
```

## Admin Capabilities

| Feature | Endpoint |
|---|---|
| List all users | GET /api/admin/users |
| Block/unblock user | POST /api/admin/users/:id/block|unblock |
| Change user role | PUT /api/admin/users/:id/role |
| List all questions (incl. hidden) | GET /api/admin/questions |
| Edit question | PUT /api/admin/questions/:id |
| Delete question | DELETE /api/admin/questions/:id |
| Toggle question visibility | POST /api/admin/questions/:id/toggle-hidden |
| Get score config | GET /api/admin/score-config |
| Update score config | PUT /api/admin/score-config |

## Theme System

Three themes defined as CSS custom property sets under `[data-theme]` selectors:
- `light` — white backgrounds, indigo accent
- `dark` — slate backgrounds, lighter accent
- `sepia` — warm cream backgrounds, amber accent

All component styles use `var(--bg-primary)`, `var(--text-primary)`, `var(--accent)` etc. so switching `data-theme` on `<html>` instantly re-themes everything.

## Multi-Environment

| Environment | Server env file | Docker Compose | MongoDB DB |
|---|---|---|---|
| dev | `.env.dev` | `docker-compose.yml` | `medgrind_dev` |
| test | `.env.test` | `docker-compose.test.yml` | `medgrind_test` |
| prod | `.env.prod` | (CI/CD → Render) | `medgrind_prod` (Atlas) |
