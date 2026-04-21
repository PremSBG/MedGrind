# Implementation Plan: MedGrind Platform

## Overview

Build the MedGrind medical MCQ platform as a monorepo with a Node.js/Express backend (`server/`) and React SPA frontend (`client/`). Implementation proceeds bottom-up: project scaffolding → data models → backend services → API routes → frontend context/pages → integration wiring. The backend uses JavaScript with Mongoose ODM against MongoDB, and the frontend uses React 18 with Vite, Tailwind CSS, and React Router v6.

## Tasks

- [x] 1. Project scaffolding and configuration
  - [x] 1.1 Initialize monorepo with `server/` and `client/` directories, create root-level package.json
    - Initialize `server/` with `npm init`, install express, mongoose, bcryptjs, jsonwebtoken, cors, express-rate-limit, dotenv
    - Install dev dependencies: jest, supertest, fast-check, mongodb-memory-server
    - Create `server/.env.example` with PORT, MONGODB_URI, JWT_SECRET, CORS_ORIGIN, NODE_ENV
    - _Requirements: 21.1, 21.2, 23.3_
  - [x] 1.2 Set up Express app entry point (`server/src/app.js`)
    - Configure CORS with `CORS_ORIGIN` env var, JSON body parser with 10KB limit, route mounting
    - Create `server/src/config/index.js` to load environment variables
    - _Requirements: 21.1, 21.2, 21.3_
  - [x] 1.3 Scaffold `client/` with Vite React template, install Tailwind CSS, React Router v6, axios
    - Create `client/.env.example` with VITE_API_URL
    - Configure `tailwind.config.js` and `vite.config.js`
    - _Requirements: 23.3_

- [x] 2. Database models and indexes
  - [x] 2.1 Create User model (`server/src/models/User.js`)
    - Define schema with all fields per design: name, email, password, collegeName, currentYear, bio, points, questionsAdded, questionsAnswered, correctAnswers, streak, lastActiveDate
    - Add timestamps option, unique email index, points descending index
    - Add pre-save hook for bcrypt hashing (10 salt rounds)
    - _Requirements: 1.5, 22.3, 22.4_
  - [x] 2.2 Create Question model (`server/src/models/Question.js`)
    - Define schema with all fields per design including embedded challengeSubSchema
    - Define ALLOWED_SUBJECTS constant, add compound index on (subject, difficulty), createdAt descending index, isHidden index
    - _Requirements: 5.6, 22.2, 22.4_
  - [x] 2.3 Create Answer model (`server/src/models/Answer.js`)
    - Define schema with user, question, selectedOptions, isCorrect fields
    - Add compound unique index on (user, question)
    - _Requirements: 9.7, 22.1, 22.4_

- [x] 3. Backend middleware
  - [x] 3.1 Create auth middleware (`server/src/middleware/auth.js`)
    - Extract Bearer token from Authorization header, verify JWT, attach decoded user to `req.user`, return 401 on failure
    - _Requirements: 3.3, 3.4, 3.6_
  - [x] 3.2 Create rate limiter middleware (`server/src/middleware/rateLimiter.js`)
    - Configure express-rate-limit: 20 requests per 15-minute window for auth routes
    - _Requirements: 18.1, 18.2_
  - [x] 3.3 Create error handler middleware (`server/src/middleware/errorHandler.js`) and AppError utility (`server/src/utils/AppError.js`)
    - Handle Mongoose validation errors (400), duplicate key errors (409), AppError instances, unknown errors (500)
    - Include stack trace in development mode
    - _Requirements: 21.4, 21.5_

- [ ] 4. Points Engine and Auth Service
  - [x] 4.1 Implement Points Engine (`server/src/utils/pointsEngine.js`)
    - Define POINT_VALUES map with all action deltas per design
    - Implement `updatePoints(userId, action)` using atomic `$inc` followed by `$max: { points: 0 }` to enforce floor of 0
    - _Requirements: 14.1, 14.2, 14.3_
  - [ ]* 4.2 Write property test for Points Engine — points floor
    - **Property 29: Points floor at zero**
    - **Validates: Requirements 14.2**
  - [ ]* 4.3 Write property test for Points Engine — action-to-delta mapping
    - **Property 30: Points Engine action-to-delta mapping**
    - **Validates: Requirements 14.3**
  - [x] 4.4 Implement Auth Service (`server/src/services/authService.js`)
    - `register(data)`: validate input, check duplicate email, create user, return JWT with id and email
    - `login(email, password)`: find user, compare password, return JWT with 7-day expiry
    - `getMe(userId)`: return user profile excluding password
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 3.3_
  - [ ]* 4.5 Write property tests for Auth Service
    - **Property 1: Valid registration produces a JWT containing the user's ID and email**
    - **Property 2: Registration rejects duplicate emails**
    - **Property 3: Registration rejects invalid input**
    - **Property 4: Passwords are stored as bcrypt hashes**
    - **Property 5: Invalid credentials produce identical 401 responses**
    - **Property 6: Valid login returns a JWT with correct payload and expiration**
    - **Validates: Requirements 1.1–1.6, 2.1–2.4**

- [x] 5. Checkpoint — Verify models, middleware, points engine, and auth service
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 6. Question and Answer Services
  - [x] 6.1 Implement Question Service (`server/src/services/questionService.js`)
    - `createQuestion(data, userId)`: validate fields (text length, option length, subject, difficulty, exactly 4 options), derive questionType from correctOptions length, create question, award 2 points via Points Engine, increment author's questionsAdded
    - `getQuestions(filters, userId)`: query non-hidden questions with optional subject/difficulty filters, look up user's answered question IDs from Answer collection, sort results with unanswered questions first within each sort group (default: newest first), paginate with skip/limit, return results with total count
    - `getQuestionById(id)`: return full question with populated author (including hidden questions)
    - `deleteQuestion(id, userId)`: verify author ownership (403 if not author), delete question
    - _Requirements: 5.1–5.9, 6.1–6.8, 7.1–7.3, 8.1–8.3_
  - [ ]* 6.2 Write property tests for Question Service
    - **Property 9: Question type is derived from correct options count**
    - **Property 10: Question creation validates text length constraints**
    - **Property 11: Question creation validates enum fields**
    - **Property 12: Question creation awards author 2 points**
    - **Property 13: Question feed excludes hidden questions and respects filters**
    - **Property 14: Pagination returns correct slices and total count**
    - **Property 15: Hidden questions are accessible by direct ID**
    - **Property 16: Only the author can delete their question**
    - **Validates: Requirements 5.1–5.9, 6.1–6.8, 7.1–7.3, 8.1–8.3**
  - [ ]* 6.3 Write property test for unanswered-first feed sorting
    - **Property 38: Unanswered questions appear before answered questions in the feed**
    - **Validates: Requirements 6.7, 6.8**
  - [x] 6.4 Implement Answer Service (`server/src/services/answerService.js`)
    - `submitAnswer(questionId, userId, selectedOptions)`: fetch question, compute isCorrect via set equality of selectedOptions vs correctOptions, create answer record (compound unique index catches duplicates → 409), increment question totalAttempts (and correctAttempts if correct), update user questionsAnswered (and correctAnswers + 10 points if correct)
    - _Requirements: 9.1–9.8_
  - [ ]* 6.5 Write property tests for Answer Service
    - **Property 17: Answer correctness is determined by set equality**
    - **Property 18: Answer submission updates points and attempt counters correctly**
    - **Property 19: One answer per user per question**
    - **Validates: Requirements 9.1–9.8**

- [ ] 7. Voting and Challenge Services
  - [x] 7.1 Implement Voting Service (`server/src/services/votingService.js`)
    - `toggleLike(questionId, userId)`: check self-vote (403), handle mutual exclusivity with downvotes, toggle like in array, update likeCount, award/deduct 3 points to author
    - `toggleDownvote(questionId, userId)`: check self-vote (403), handle mutual exclusivity with likes, toggle downvote, update downvoteCount, deduct/award 3 points to author, check auto-hide threshold (net downvotes ≥ 5 → set isHidden, deduct 10 points)
    - `toggleApproval(questionId, userId)`: check self-vote (403), toggle approval independently of likes/downvotes, update approvalCount, award/deduct 5 points to author
    - _Requirements: 10.1–10.6, 11.1–11.7, 12.1–12.6_
  - [ ]* 7.2 Write property tests for Voting Service
    - **Property 20: Vote toggle behavior (likes, downvotes, approvals)**
    - **Property 21: Likes and downvotes are mutually exclusive**
    - **Property 22: Approvals are independent of likes/downvotes**
    - **Property 23: Self-voting returns 403**
    - **Property 24: Voting point changes match the defined point values**
    - **Property 25: Auto-hide triggers at net downvotes ≥ 5**
    - **Validates: Requirements 10.1–10.6, 11.1–11.7, 12.1–12.6**
  - [x] 7.3 Implement Challenge Service (`server/src/services/challengeService.js`)
    - `createChallenge(questionId, userId, data)`: validate reasoning length (≤ 500), validate suggestedCorrectOptions, add challenge subdocument to question
    - `agreeChallenge(questionId, challengeId, userId)`: check duplicate agree (409), increment agreeCount, if agreeCount reaches 3 → resolve challenge, update question correctOptions, recalculate questionType, award challenger 7 points
    - _Requirements: 13.1–13.6_
  - [ ]* 7.4 Write property tests for Challenge Service
    - **Property 26: Challenge creation and validation**
    - **Property 27: Challenge resolution at 3 agrees**
    - **Property 28: Duplicate challenge agreement returns 409**
    - **Validates: Requirements 13.1–13.6**

- [ ] 8. User Service and Streak Logic
  - [x] 8.1 Implement User Service (`server/src/services/userService.js`)
    - `getProfile(userId)`: return user profile excluding password, 404 if not found
    - `updateProfile(userId, data)`: validate bio ≤ 200 chars, update allowed fields (name, collegeName, currentYear, bio), return updated profile
    - `getLeaderboard(page, limit)`: return users sorted by points descending with name, collegeName, points, correctAnswers, questionsAdded
    - `updateStreak(userId)`: implement streak logic — same day: no-op; previous day: increment streak + 1 point; older/null: reset to 1
    - _Requirements: 15.1–15.4, 16.1–16.4, 17.1–17.3_
  - [ ]* 8.2 Write property tests for User Service
    - **Property 8: Profile responses never contain the password field**
    - **Property 31: Streak update logic**
    - **Property 32: Profile update validates bio length**
    - **Property 33: Leaderboard is sorted by points descending**
    - **Validates: Requirements 15.1–15.4, 16.1–16.4, 17.1–17.3**

- [x] 9. Checkpoint — Verify all backend services and property tests
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 10. Backend controllers and routes
  - [x] 10.1 Create Auth controller and routes (`server/src/controllers/authController.js`, `server/src/routes/auth.js`)
    - POST `/api/auth/register` (rate limited), POST `/api/auth/login` (rate limited), GET `/api/auth/me` (auth required)
    - Controllers parse request, call auth service, format response
    - _Requirements: 1.1, 2.1, 3.3, 18.1_
  - [x] 10.2 Create Question controller and routes (`server/src/controllers/questionController.js`, `server/src/routes/questions.js`)
    - GET `/api/questions` (auth, pass userId for unanswered-first sorting), POST `/api/questions` (auth), GET `/api/questions/:id` (auth), DELETE `/api/questions/:id` (auth)
    - _Requirements: 5.1, 6.1, 6.7, 7.1, 8.1_
  - [x] 10.3 Create Answer controller (`server/src/controllers/answerController.js`)
    - POST `/api/questions/:id/answer` (auth) — mounted on questions routes
    - _Requirements: 9.1_
  - [x] 10.4 Create Voting controller (`server/src/controllers/votingController.js`)
    - POST `/api/questions/:id/like`, `/api/questions/:id/downvote`, `/api/questions/:id/approve` (all auth) — mounted on questions routes
    - _Requirements: 10.1, 11.1, 12.1_
  - [x] 10.5 Create Challenge controller (`server/src/controllers/challengeController.js`)
    - POST `/api/questions/:id/challenge`, POST `/api/questions/:id/challenge/:challengeId/agree` (all auth) — mounted on questions routes
    - _Requirements: 13.1, 13.3_
  - [x] 10.6 Create User controller and routes (`server/src/controllers/userController.js`, `server/src/routes/users.js`)
    - GET `/api/users/leaderboard` (auth), GET `/api/users/:id` (auth), PUT `/api/users/profile` (auth)
    - _Requirements: 16.1, 16.2, 17.1_
  - [x] 10.7 Wire all routes into `server/src/app.js`, attach error handler middleware as last middleware
    - Call `updateStreak(req.user.id)` in auth middleware (or a post-auth middleware) for streak tracking on every authenticated request
    - _Requirements: 15.1, 21.4_
  - [ ]* 10.8 Write property test for auth middleware
    - **Property 7: Auth middleware rejects invalid tokens**
    - **Validates: Requirements 3.3, 3.4, 3.6**
  - [ ]* 10.9 Write property test for error handler and request body limit
    - **Property 34: Request body size limit**
    - **Property 35: Error handler produces consistent JSON responses**
    - **Validates: Requirements 21.3, 21.4, 21.5**

- [x] 11. Checkpoint — Verify full backend API with routes, controllers, and middleware
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 12. Frontend authentication and routing
  - [x] 12.1 Create API service (`client/src/api/apiClient.js`)
    - Configure axios instance with base URL from env, request interceptor to attach JWT from localStorage, response interceptor to handle 401 → logout
    - _Requirements: 3.1, 3.6_
  - [x] 12.2 Create AuthContext (`client/src/context/AuthContext.jsx`)
    - Provide user, token, isAuthenticated, loading state
    - Implement login, register, logout, updateProfile functions
    - On mount, check localStorage for token and call GET /api/auth/me to validate
    - _Requirements: 3.1, 3.2, 3.5, 20.1, 20.2, 20.3_
  - [ ]* 12.3 Write property test for AuthContext round-trip
    - **Property 37: Frontend auth context round-trip**
    - **Validates: Requirements 3.1, 3.5, 20.3**
  - [x] 12.4 Create shared components: Navbar (`client/src/components/Navbar.jsx`), ProtectedRoute (`client/src/components/ProtectedRoute.jsx`), LoadingSpinner (`client/src/components/LoadingSpinner.jsx`)
    - Navbar: links to feed, create question, leaderboard, profile; show on authenticated pages
    - ProtectedRoute: check isAuthenticated, redirect to `/` if false
    - _Requirements: 4.1, 4.2, 4.3, 19.2, 19.3_
  - [x] 12.5 Set up React Router in `client/src/App.jsx`
    - Define all routes: `/` (login), `/register`, `/questions` (feed), `/questions/new`, `/questions/:id`, `/profile/:userId`, `/profile/edit`, `/leaderboard`
    - Wrap protected routes with ProtectedRoute component
    - _Requirements: 4.3, 19.1_

- [ ] 13. Frontend pages — Auth and Question Feed
  - [x] 13.1 Create LoginPage (`client/src/pages/LoginPage.jsx`)
    - Email/password form, call AuthContext login, redirect to /questions on success, display errors inline
    - _Requirements: 2.1_
  - [x] 13.2 Create RegisterPage (`client/src/pages/RegisterPage.jsx`)
    - Form with name, email, password, collegeName, currentYear fields, call AuthContext register, redirect to /questions on success
    - _Requirements: 1.1_
  - [x] 13.3 Create QuestionFeedPage (`client/src/pages/QuestionFeedPage.jsx`)
    - Fetch paginated questions from GET /api/questions, display question cards with subject, difficulty, vote counts
    - Implement subject and difficulty filter dropdowns, sort selector
    - Display unanswered questions above answered ones (backend handles sorting, frontend renders in order)
    - Implement pagination controls using total count from response
    - _Requirements: 6.1–6.8, 19.3_
  - [x] 13.4 Create CreateQuestionPage (`client/src/pages/CreateQuestionPage.jsx`)
    - Form with questionText, 4 option fields (A–D), correct option checkboxes, subject dropdown, difficulty dropdown, optional explanation
    - Validate field lengths client-side, submit to POST /api/questions, redirect to feed on success
    - _Requirements: 5.1–5.9_

- [ ] 14. Frontend pages — Question Detail, Profile, Leaderboard
  - [x] 14.1 Create QuestionDetailPage (`client/src/pages/QuestionDetailPage.jsx`)
    - Fetch question by ID, display full question with options, vote counts, attempt stats, author info
    - Answer submission form: option selection, submit, show correctness result and explanation
    - Like/downvote/approve buttons with toggle behavior, disable self-vote
    - Challenge section: display existing challenges, submit new challenge form, agree button
    - Delete button visible only to author
    - _Requirements: 7.1, 9.1, 10.1, 11.1, 12.1, 13.1, 8.1_
  - [x] 14.2 Create ProfilePage (`client/src/pages/ProfilePage.jsx`)
    - Fetch user profile by ID, display name, collegeName, currentYear, bio, points, stats, streak, member since
    - Show edit button if viewing own profile
    - _Requirements: 16.1, 16.4_
  - [x] 14.3 Create EditProfilePage (`client/src/pages/EditProfilePage.jsx`)
    - Form with name, collegeName, currentYear, bio fields, validate bio ≤ 200 chars, submit to PUT /api/users/profile
    - _Requirements: 16.2, 16.3_
  - [x] 14.4 Create LeaderboardPage (`client/src/pages/LeaderboardPage.jsx`)
    - Fetch leaderboard from GET /api/users/leaderboard, display ranked table with name, college, points, correctAnswers, questionsAdded
    - _Requirements: 17.1, 17.2, 17.3_

- [x] 15. Checkpoint — Verify full frontend renders and connects to backend API
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 16. Documentation and deployment config
  - [x] 16.1 Create `README.md` with project overview, feature list, tech stack, and local development setup instructions
    - Include instructions for running `npm install` in both client/ and server/, setting up .env files, starting dev servers
    - _Requirements: 23.2_
  - [x] 16.2 Create `DEPLOYMENT.md` with step-by-step deployment instructions for Vercel (frontend), Render.com (backend), and MongoDB Atlas (database)
    - _Requirements: 23.1_
  - [ ]* 16.3 Write property test for Mongoose timestamps
    - **Property 36: Mongoose timestamps on all documents**
    - **Validates: Requirements 22.4**

- [x] 17. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- The backend `GET /api/questions` endpoint looks up the requesting user's answer history to sort unanswered questions first within each filter/sort group
- Property tests validate universal correctness properties using fast-check
- Unit tests validate specific examples and edge cases
