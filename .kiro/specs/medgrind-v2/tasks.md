# Tasks: MedGrind v2

## Completed

- [x] Replace JWT auth with Firebase Admin SDK token verification
- [x] Add `firebaseUid`, `role`, `isBlocked`, `avatarUrl` to User model
- [x] Create Comment model with soft delete
- [x] Create ScoreConfig singleton model
- [x] Rewrite auth middleware for Firebase ID token verification
- [x] Add adminOnly middleware
- [x] Create admin service (user management, question management)
- [x] Create comment service + controller + routes
- [x] Create scoreConfig service (get, update, getPointValues)
- [x] Update pointsEngine to use live ScoreConfig from DB
- [x] Add `/api/admin/*` routes (all behind auth + adminOnly)
- [x] Add `/api/scores` public score doc route
- [x] Add comment routes to `/api/questions/:id/comments`
- [x] Multi-env config loader (dev/test/prod)
- [x] Firebase client SDK config (email + Google OAuth)
- [x] AuthContext with Firebase onAuthStateChanged + DB sync
- [x] ThemeContext with light/dark/sepia CSS variables
- [x] Login page with Google button + email form
- [x] Register page with Google + email
- [x] SetupProfile page (shown after Firebase sign-in for new users)
- [x] QuestionCard component (inline answer, voting, explanation, comments toggle)
- [x] CommentSection component (list + post + delete)
- [x] Inline QuestionFeedPage (filters, pagination, QuestionCard per question)
- [x] AdminPage (3 tabs: Questions, Users, Scoring)
- [x] ScorePage (public scoring documentation)
- [x] Navbar with theme switcher + admin link
- [x] ProtectedRoute with adminOnly prop
- [x] App.jsx with all routes including /setup-profile and /admin
- [x] Server Dockerfile (Node 20 Alpine + health check)
- [x] Client Dockerfile (multi-stage Vite + Nginx)
- [x] docker-compose.yml (dev: server + client + mongo)
- [x] docker-compose.test.yml
- [x] nginx.conf for SPA routing
- [x] Makefile with env shortcuts
- [x] Updated README.md
- [x] Updated DEPLOYMENT.md
- [x] Updated .kiro design + requirements + tasks

## Remaining / Future

- [ ] Password reset flow (Firebase sendPasswordResetEmail)
- [ ] Emoji reactions on comments
- [ ] Image attachments in questions (Firebase Storage)
- [ ] Real-time comment updates (WebSocket or Firebase Realtime DB)
- [ ] Email notifications (Firebase Cloud Messaging or SendGrid)
- [ ] Question tagging / custom tags beyond subject
- [ ] Bookmarked questions per user
- [ ] Mobile app (React Native sharing the same API)
- [ ] Analytics dashboard for admin (question attempt rates, active users)
