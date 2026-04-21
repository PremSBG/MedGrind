# Requirements: MedGrind v2

## New Requirements (additions to v1)

### R-A1: Firebase Authentication
- Email/password and Google OAuth sign-in via Firebase
- Server verifies Firebase ID tokens (no password stored on our server)
- New users complete a profile setup step after Firebase sign-in
- Google sign-in pre-fills name and avatar from Google profile

### R-A2: Admin Role
- Users have a `role` field: `user` or `admin`
- Admin-only routes protected by `adminOnly` middleware (403 for non-admins)
- First admin set manually in DB; admins can promote others via Admin Panel

### R-A3: Admin Panel — Questions
- Admin can view all questions including hidden ones
- Admin can edit: questionText, options, correctOptions, subject, difficulty, explanation
- Admin can delete any question permanently
- Admin can toggle visibility (hide/unhide) on any question

### R-A4: Admin Panel — Users
- Admin can view all registered users with stats
- Admin can block a user (with optional reason); blocked users get 403 on all requests
- Admin can unblock a user
- Admin can promote/demote user roles (cannot demote self)

### R-A5: Admin Panel — Score Config
- Admin can view current point values for all 11 action types
- Admin can edit any point value (positive or negative integer)
- Changes are stored in DB and applied to all future point calculations
- Point values persist across server restarts

### R-A6: Score Document (Public)
- Any authenticated user can view the scoring rules at `/scores`
- Page shows all actions, their point values, and human-readable descriptions
- Grouped into "Earning" and "Deductions" sections

### R-A7: Inline Question Feed
- Questions displayed directly on feed with all 4 options visible
- Users can select and submit answers without navigating to a detail page
- After submission: correct/wrong feedback shown inline, explanation collapsible
- Already-answered questions show their correct answer inline

### R-A8: Discussion / Comment System
- Each question has a collapsible comment thread
- Authenticated users can post text comments (max 1000 chars)
- Comments are paginated (newest at bottom, oldest first)
- Comment author or admin can delete a comment (soft delete)
- Admin badge shown next to admin comments

### R-A9: Theme Switcher
- Three themes available: Light, Dark, Sepia
- Theme toggled via button in Navbar (cycles through themes)
- Choice persisted to localStorage
- All UI components use CSS custom properties that respond to theme

### R-A10: Multi-Environment Support
- Server loads env file based on NODE_ENV: `.env.dev`, `.env.test`, `.env.prod`
- Docker Compose files for dev and test environments
- Makefile with shortcuts for all common operations
- Client env files for per-environment API URLs and Firebase config

### R-A11: Docker Support
- Server: Node 20 Alpine Dockerfile with health check
- Client: Multi-stage build (Vite build → Nginx serve) with SPA routing
- `docker-compose.yml` wires server + client + MongoDB for local dev
- `docker-compose.test.yml` for isolated test environment

## Retained Requirements from v1

All original requirements (user registration, login, question CRUD, answer submission, voting, challenges, points, streaks, leaderboard, rate limiting) are retained and updated to work with the new Firebase auth system.
