# Design Document: MedGrind Platform

## Overview

MedGrind is a community-driven medical MCQ platform structured as a monorepo with a React SPA frontend (`client/`) and a Node.js/Express REST API backend (`server/`). The system follows a layered architecture: the frontend communicates with the backend exclusively through a RESTful JSON API, the backend organizes logic into route → controller → service → model layers, and MongoDB serves as the persistence layer via Mongoose ODM.

The platform supports user registration/login with JWT-based auth, question CRUD with voting (likes, downvotes, approvals), answer submission with correctness checking, answer challenges with community resolution, a points/gamification engine, daily streaks, and a leaderboard.

### Key Design Decisions

1. **Layered backend architecture** (routes → controllers → services → models): Keeps route definitions thin, business logic testable in isolation, and data access encapsulated in Mongoose models.
2. **JWT stored in localStorage**: Simpler than httpOnly cookies for a SPA on separate domains (Vercel frontend, Render backend). Trade-off: XSS vulnerability — mitigated by CSP headers and input sanitization.
3. **Atomic MongoDB `$inc` for points**: Avoids read-modify-write race conditions on the points field. The Points_Engine uses `$inc` and `$max` operators to enforce the floor of 0.
4. **Compound unique index on Answer(user, question)**: Enforces one-answer-per-user-per-question at the database level, making the constraint durable regardless of application-level bugs.
5. **Pagination via skip/limit**: Acceptable for the expected dataset size on Atlas free tier. If the dataset grows large, cursor-based pagination would be a better fit.

## Architecture

### System Architecture Diagram

```mermaid
graph TB
    subgraph "Client (Vercel)"
        FE[React SPA<br/>Vite + Tailwind + React Router v6]
    end

    subgraph "Server (Render.com)"
        API[Express.js API Server]
        MW[Middleware Layer<br/>auth, rateLimiter, errorHandler]
        CTRL[Controllers]
        SVC[Services Layer<br/>Auth, User, Question,<br/>Answer, Voting, Challenge]
        PE[Points Engine]
    end

    subgraph "Database (MongoDB Atlas)"
        DB[(MongoDB)]
    end

    FE -- "REST API (JSON)<br/>Authorization: Bearer JWT" --> API
    API --> MW --> CTRL --> SVC
    SVC --> PE
    SVC --> DB
    PE --> DB
```

### Backend Layer Responsibilities

```mermaid
graph LR
    Routes["Routes<br/>URL mapping,<br/>middleware binding"] --> Controllers["Controllers<br/>Request parsing,<br/>response formatting"]
    Controllers --> Services["Services<br/>Business logic,<br/>validation"]
    Services --> Models["Models<br/>Mongoose schemas,<br/>DB operations"]
    Services --> PointsEngine["Points Engine<br/>Atomic point updates"]
```

- **Routes**: Define HTTP method + path, attach middleware (auth, rate limiting), delegate to controllers.
- **Controllers**: Parse `req.params`, `req.body`, `req.query`; call services; format HTTP responses. No business logic.
- **Services**: All business logic lives here. Validation, authorization checks, orchestrating model calls, invoking the Points Engine.
- **Models**: Mongoose schema definitions, indexes, instance/static methods. No business logic beyond schema validation.
- **Points Engine**: A utility module exposing `updatePoints(userId, action)` that maps action names to point deltas and executes atomic `$inc` with a floor of 0.

### Frontend Architecture

```mermaid
graph TB
    subgraph "React App"
        Router[React Router v6<br/>BrowserRouter]
        AuthCtx[AuthContext<br/>user, token, isAuthenticated]
        API_SVC[API Service<br/>axios instance with interceptor]

        subgraph "Pages"
            Login[LoginPage]
            Register[RegisterPage]
            Feed[QuestionFeedPage]
            Create[CreateQuestionPage]
            Detail[QuestionDetailPage]
            Profile[ProfilePage]
            EditProfile[EditProfilePage]
            Leaderboard[LeaderboardPage]
        end

        subgraph "Shared Components"
            Navbar[Navbar]
            ProtectedRoute[ProtectedRoute]
            Spinner[LoadingSpinner]
        end
    end

    Router --> ProtectedRoute --> Pages
    Pages --> API_SVC
    API_SVC -- "HTTP + JWT" --> Backend
    AuthCtx --> Pages
    AuthCtx --> Navbar
```

- **AuthContext**: React Context providing `user`, `token`, `isAuthenticated`, and functions `login()`, `register()`, `logout()`, `updateProfile()`. Wraps the entire app.
- **API Service**: An axios instance with a request interceptor that attaches the JWT from AuthContext/localStorage. A response interceptor handles 401s by triggering logout.
- **ProtectedRoute**: A wrapper component that checks `isAuthenticated` and redirects to `/` (login) if false.

## Components and Interfaces

### Backend API Endpoints

| Method | Path | Auth | Rate Limited | Controller | Description |
|--------|------|------|-------------|------------|-------------|
| POST | `/api/auth/register` | No | Yes (20/15min) | AuthController.register | Register new user |
| POST | `/api/auth/login` | No | Yes (20/15min) | AuthController.login | Login, return JWT |
| GET | `/api/auth/me` | Yes | No | AuthController.getMe | Get current user profile |
| GET | `/api/questions` | Yes | No | QuestionController.getQuestions | List/filter questions (paginated, unanswered-first) |
| POST | `/api/questions` | Yes | No | QuestionController.createQuestion | Create a new question |
| GET | `/api/questions/:id` | Yes | No | QuestionController.getQuestion | Get question detail |
| DELETE | `/api/questions/:id` | Yes | No | QuestionController.deleteQuestion | Delete own question |
| POST | `/api/questions/:id/answer` | Yes | No | AnswerController.submitAnswer | Submit answer |
| POST | `/api/questions/:id/like` | Yes | No | VotingController.toggleLike | Toggle like |
| POST | `/api/questions/:id/downvote` | Yes | No | VotingController.toggleDownvote | Toggle downvote |
| POST | `/api/questions/:id/approve` | Yes | No | VotingController.toggleApproval | Toggle approval |
| POST | `/api/questions/:id/challenge` | Yes | No | ChallengeController.createChallenge | Submit challenge |
| POST | `/api/questions/:id/challenge/:challengeId/agree` | Yes | No | ChallengeController.agreeChallenge | Agree with challenge |
| GET | `/api/users/:id` | Yes | No | UserController.getProfile | Get user profile |
| PUT | `/api/users/profile` | Yes | No | UserController.updateProfile | Update own profile |
| GET | `/api/users/leaderboard` | Yes | No | UserController.getLeaderboard | Get leaderboard |

### Backend Directory Structure

```
server/
├── src/
│   ├── config/
│   │   └── index.js          # Environment config loader
│   ├── middleware/
│   │   ├── auth.js            # JWT verification middleware
│   │   ├── rateLimiter.js     # Rate limiting for auth routes
│   │   └── errorHandler.js    # Global error handler
│   ├── models/
│   │   ├── User.js
│   │   ├── Question.js
│   │   └── Answer.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── questions.js
│   │   └── users.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── questionController.js
│   │   ├── answerController.js
│   │   ├── votingController.js
│   │   ├── challengeController.js
│   │   └── userController.js
│   ├── services/
│   │   ├── authService.js
│   │   ├── questionService.js
│   │   ├── answerService.js
│   │   ├── votingService.js
│   │   ├── challengeService.js
│   │   └── userService.js
│   ├── utils/
│   │   └── pointsEngine.js
│   └── app.js                 # Express app setup
├── .env.example
└── package.json
```

### Frontend Directory Structure

```
client/
├── src/
│   ├── api/
│   │   └── apiClient.js       # Axios instance + interceptors
│   ├── context/
│   │   └── AuthContext.jsx     # Auth state + provider
│   ├── components/
│   │   ├── Navbar.jsx
│   │   ├── ProtectedRoute.jsx
│   │   └── LoadingSpinner.jsx
│   ├── pages/
│   │   ├── LoginPage.jsx
│   │   ├── RegisterPage.jsx
│   │   ├── QuestionFeedPage.jsx
│   │   ├── CreateQuestionPage.jsx
│   │   ├── QuestionDetailPage.jsx
│   │   ├── ProfilePage.jsx
│   │   ├── EditProfilePage.jsx
│   │   └── LeaderboardPage.jsx
│   ├── App.jsx
│   └── main.jsx
├── .env.example
├── index.html
├── tailwind.config.js
├── vite.config.js
└── package.json
```

### Key Service Interfaces

#### Points Engine

```javascript
// server/src/utils/pointsEngine.js

const POINT_VALUES = {
  CORRECT_ANSWER: 10,
  ADD_QUESTION: 2,
  QUESTION_LIKED: 3,
  LIKE_REMOVED: -3,
  QUESTION_APPROVED: 5,
  APPROVAL_REMOVED: -5,
  QUESTION_DOWNVOTED: -3,
  DOWNVOTE_REMOVED: 3,
  QUESTION_AUTO_HIDDEN: -10,
  CHALLENGE_ACCEPTED: 7,
  DAILY_STREAK: 1,
};

/**
 * Atomically update user points. Uses $inc with a follow-up
 * $max to enforce a floor of 0.
 * @param {string} userId
 * @param {string} action - Key from POINT_VALUES
 * @returns {Promise<Document>} Updated user document
 */
async function updatePoints(userId, action) { ... }
```

#### Auth Middleware

```javascript
// server/src/middleware/auth.js

/**
 * Express middleware that:
 * 1. Extracts Bearer token from Authorization header
 * 2. Verifies JWT using JWT_SECRET
 * 3. Attaches decoded user ({ id, email }) to req.user
 * 4. Returns 401 if token is missing/invalid/expired
 */
function authMiddleware(req, res, next) { ... }
```

#### Voting Service (example: toggleLike)

```javascript
// server/src/services/votingService.js

/**
 * Toggle like on a question.
 * - If user already liked: remove like, decrement likeCount, deduct author points
 * - If user has downvote: remove downvote first, then apply like
 * - If fresh like: add like, increment likeCount, award author points
 * - Self-vote: throws 403
 * @param {string} questionId
 * @param {string} userId
 * @returns {Promise<Document>} Updated question
 */
async function toggleLike(questionId, userId) { ... }
```

#### Streak Service

```javascript
// server/src/services/userService.js

/**
 * Update user streak based on lastActiveDate:
 * - Same day: no-op
 * - Previous day: increment streak, award point
 * - Older / null: reset streak to 1
 * Updates lastActiveDate to today.
 * @param {string} userId
 * @returns {Promise<void>}
 */
async function updateStreak(userId) { ... }
```

### Frontend AuthContext Interface

```typescript
// Conceptual interface (implemented in JSX)
interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  login(email: string, password: string): Promise<void>;
  register(data: RegisterData): Promise<void>;
  logout(): void;
  updateProfile(data: ProfileUpdateData): Promise<void>;
}
```


## Data Models

### User Schema

```javascript
// server/src/models/User.js
const userSchema = new mongoose.Schema({
  name:             { type: String, required: true, trim: true },
  email:            { type: String, required: true, unique: true, lowercase: true, trim: true },
  password:         { type: String, required: true, minlength: 6 },
  collegeName:      { type: String, required: true, trim: true },
  currentYear:      { type: Number, required: true, min: 1, max: 6 },
  bio:              { type: String, default: '', maxlength: 200 },
  points:           { type: Number, default: 0, min: 0 },
  questionsAdded:   { type: Number, default: 0 },
  questionsAnswered:{ type: Number, default: 0 },
  correctAnswers:   { type: Number, default: 0 },
  streak:           { type: Number, default: 0 },
  lastActiveDate:   { type: Date, default: null },
}, { timestamps: true });

// Indexes
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ points: -1 }); // Leaderboard sorting
```

**Field notes:**
- `password` is stored as a bcrypt hash (10 salt rounds). Never returned in API responses.
- `points` has `min: 0` at the schema level as a safety net; the Points Engine enforces this atomically.
- `lastActiveDate` stores the calendar date (midnight UTC) of the user's last activity for streak calculation.

### Question Schema

```javascript
// server/src/models/Question.js
const challengeSubSchema = new mongoose.Schema({
  user:                  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reasoning:             { type: String, required: true, maxlength: 500 },
  suggestedCorrectOptions: [{ type: String, enum: ['A', 'B', 'C', 'D'] }],
  agrees:                [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  agreeCount:            { type: Number, default: 0 },
  resolved:              { type: Boolean, default: false },
}, { timestamps: true });

const questionSchema = new mongoose.Schema({
  author:          { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  questionText:    { type: String, required: true, maxlength: 1000 },
  options: {
    A: { type: String, required: true, maxlength: 300 },
    B: { type: String, required: true, maxlength: 300 },
    C: { type: String, required: true, maxlength: 300 },
    D: { type: String, required: true, maxlength: 300 },
  },
  correctOptions:  [{ type: String, enum: ['A', 'B', 'C', 'D'], required: true }],
  questionType:    { type: String, enum: ['single', 'multiple'], required: true },
  subject:         { type: String, required: true, enum: ALLOWED_SUBJECTS },
  difficulty:      { type: String, required: true, enum: ['Easy', 'Medium', 'Hard'] },
  explanation:     { type: String, default: '' },

  // Voting
  likes:           [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  likeCount:       { type: Number, default: 0 },
  downvotes:       [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  downvoteCount:   { type: Number, default: 0 },
  approvals:       [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  approvalCount:   { type: Number, default: 0 },
  isHidden:        { type: Boolean, default: false },

  // Attempts
  totalAttempts:   { type: Number, default: 0 },
  correctAttempts: { type: Number, default: 0 },

  // Challenges (embedded subdocuments)
  challenges:      [challengeSubSchema],
}, { timestamps: true });

// Indexes
questionSchema.index({ subject: 1, difficulty: 1 });
questionSchema.index({ createdAt: -1 });
questionSchema.index({ isHidden: 1 });
```

**Field notes:**
- `options` is a fixed object with keys A–D rather than an array, making it explicit that exactly 4 options exist.
- `correctOptions` is an array to support both single and multiple correct answers.
- `questionType` is derived from `correctOptions.length` at creation time and recalculated when a challenge is resolved.
- Challenges are embedded subdocuments rather than a separate collection — they're always accessed with their parent question and the expected volume per question is small.
- `likes`, `downvotes`, `approvals` arrays store user ObjectIds for toggle logic. The corresponding `*Count` fields are denormalized for efficient sorting/display.

### Answer Schema

```javascript
// server/src/models/Answer.js
const answerSchema = new mongoose.Schema({
  user:            { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  question:        { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
  selectedOptions: [{ type: String, enum: ['A', 'B', 'C', 'D'], required: true }],
  isCorrect:       { type: Boolean, required: true },
}, { timestamps: true });

// Compound unique index: one answer per user per question
answerSchema.index({ user: 1, question: 1 }, { unique: true });
```

**Field notes:**
- `isCorrect` is computed at submission time by comparing `selectedOptions` against `question.correctOptions` (set equality).
- The compound unique index on `(user, question)` enforces the one-answer constraint at the database level, producing a duplicate key error (caught as 409 Conflict) on re-submission.

### Allowed Subjects

```javascript
const ALLOWED_SUBJECTS = [
  'Anatomy', 'Physiology', 'Biochemistry', 'Pathology',
  'Pharmacology', 'Microbiology', 'Forensic Medicine',
  'Community Medicine', 'Medicine', 'Surgery',
  'Obstetrics & Gynecology', 'Pediatrics', 'Ophthalmology',
  'ENT', 'Orthopedics', 'Dermatology', 'Psychiatry',
  'Radiology', 'Anesthesiology',
];
```

### Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ QUESTION : authors
    USER ||--o{ ANSWER : submits
    QUESTION ||--o{ ANSWER : receives
    QUESTION ||--o{ CHALLENGE : has
    USER ||--o{ CHALLENGE : creates

    USER {
        ObjectId _id
        String name
        String email
        String password
        String collegeName
        Number currentYear
        String bio
        Number points
        Number questionsAdded
        Number questionsAnswered
        Number correctAnswers
        Number streak
        Date lastActiveDate
    }

    QUESTION {
        ObjectId _id
        ObjectId author
        String questionText
        Object options
        Array correctOptions
        String questionType
        String subject
        String difficulty
        Array likes
        Number likeCount
        Array downvotes
        Number downvoteCount
        Array approvals
        Number approvalCount
        Boolean isHidden
        Number totalAttempts
        Number correctAttempts
        Array challenges
    }

    ANSWER {
        ObjectId _id
        ObjectId user
        ObjectId question
        Array selectedOptions
        Boolean isCorrect
    }

    CHALLENGE {
        ObjectId _id
        ObjectId user
        String reasoning
        Array suggestedCorrectOptions
        Array agrees
        Number agreeCount
        Boolean resolved
    }
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Valid registration produces a JWT containing the user's ID and email

*For any* valid registration input (non-empty name, valid email, password ≥ 6 chars, collegeName, currentYear in 1–6), calling the register service should create a user record and return a JWT whose decoded payload contains the new user's `id` and `email`.

**Validates: Requirements 1.1**

### Property 2: Registration rejects duplicate emails

*For any* valid registration input, if a user with that email already exists, the register service should throw/return a 409 Conflict error.

**Validates: Requirements 1.2**

### Property 3: Registration rejects invalid input

*For any* registration request where the password is shorter than 6 characters, or any required field (name, email, password, collegeName, currentYear) is missing, or currentYear is outside 1–6, the register service should throw/return a 400 Bad Request error.

**Validates: Requirements 1.3, 1.4, 1.6**

### Property 4: Passwords are stored as bcrypt hashes

*For any* successfully registered user, the stored password field should be a valid bcrypt hash and should not equal the plaintext password.

**Validates: Requirements 1.5**

### Property 5: Invalid credentials produce identical 401 responses

*For any* login attempt with either a non-existent email or an incorrect password, the auth service should return a 401 status with the same generic error message, preventing user enumeration.

**Validates: Requirements 2.1, 2.2, 2.3, 2.4**

### Property 6: Valid login returns a JWT with correct payload and expiration

*For any* registered user logging in with correct credentials, the returned JWT should decode to contain the user's `id` and `email`, and have an expiration approximately 7 days in the future.

**Validates: Requirements 2.1**

### Property 7: Auth middleware rejects invalid tokens

*For any* request with a missing, malformed, or expired Bearer token, the auth middleware should return 401 Unauthorized. *For any* request with a valid Bearer token, the middleware should attach the decoded user to `req.user` and call `next()`.

**Validates: Requirements 3.3, 3.4, 3.6**

### Property 8: Profile responses never contain the password field

*For any* user, both the `/api/auth/me` and `/api/users/:id` endpoints should return profile data that does not include the `password` field.

**Validates: Requirements 3.3, 16.1**

### Property 9: Question type is derived from correct options count

*For any* question creation where `correctOptions` has exactly 1 element, `questionType` should be `"single"`. *For any* question creation where `correctOptions` has more than 1 element, `questionType` should be `"multiple"`.

**Validates: Requirements 5.2, 5.3**

### Property 10: Question creation validates text length constraints

*For any* question creation request where `questionText` exceeds 1000 characters or any option text exceeds 300 characters, the service should reject with a 400 error.

**Validates: Requirements 5.4, 5.5**

### Property 11: Question creation validates enum fields

*For any* question creation request where `subject` is not in the allowed subjects list, or `difficulty` is not in `["Easy", "Medium", "Hard"]`, or the options object does not have exactly keys A, B, C, D, the service should reject with a 400 error.

**Validates: Requirements 5.6, 5.7, 5.9**

### Property 12: Question creation awards author 2 points

*For any* successful question creation, the author's `points` should increase by exactly 2 and `questionsAdded` should increase by 1.

**Validates: Requirements 5.8**

### Property 13: Question feed excludes hidden questions and respects filters

*For any* set of questions in the database, the feed endpoint should return only non-hidden questions. When a `subject` filter is applied, all returned questions should match that subject. When a `difficulty` filter is applied, all returned questions should match that difficulty. Results should be sorted by the specified sort criteria (default: newest first), with unanswered questions appearing before answered questions within each sort group.

**Validates: Requirements 6.1, 6.2, 6.3, 6.5, 6.7**

### Property 14: Pagination returns correct slices and total count

*For any* page number `p` and limit `l`, the feed endpoint should return at most `l` questions corresponding to the correct offset, and the `total` field should equal the count of all matching non-hidden questions.

**Validates: Requirements 6.4, 6.6**

### Property 15: Hidden questions are accessible by direct ID

*For any* hidden question, fetching it by ID should return the full question data, even though it is excluded from the feed.

**Validates: Requirements 7.1, 7.3**

### Property 16: Only the author can delete their question

*For any* question, the author should be able to delete it (200 OK). *For any* non-author user attempting to delete the same question, the service should return 403 Forbidden.

**Validates: Requirements 8.1, 8.2**

### Property 17: Answer correctness is determined by set equality of selected and correct options

*For any* question with `correctOptions` C and any user submission with `selectedOptions` S, the `isCorrect` field should be `true` if and only if S and C are equal as sets (same elements, regardless of order).

**Validates: Requirements 9.1**

### Property 18: Answer submission updates points and attempt counters correctly

*For any* answer submission: `totalAttempts` on the question increments by 1, `questionsAnswered` on the user increments by 1. If the answer is correct: user `points` increase by 10, `correctAttempts` on the question increments by 1, and `correctAnswers` on the user increments by 1. If incorrect: user `points` remain unchanged and `correctAttempts` is unchanged.

**Validates: Requirements 9.2, 9.3, 9.4, 9.5, 9.8**

### Property 19: One answer per user per question

*For any* user who has already answered a question, submitting another answer for the same question should return a 409 Conflict error.

**Validates: Requirements 9.6, 9.7**

### Property 20: Vote toggle behavior (likes, downvotes, approvals)

*For any* non-author user and any question:
- Toggling a like/downvote/approval once adds the user to the respective array and increments the count.
- Toggling the same vote type again removes the user and decrements the count (round-trip).

**Validates: Requirements 10.1, 10.2, 11.1, 11.2, 12.1, 12.2**

### Property 21: Likes and downvotes are mutually exclusive

*For any* question and any non-author user, if the user has a downvote and then likes, the downvote should be removed and the like applied. Conversely, if the user has a like and then downvotes, the like should be removed and the downvote applied. At no point should a user appear in both the `likes` and `downvotes` arrays simultaneously.

**Validates: Requirements 10.3, 11.3**

### Property 22: Approvals are independent of likes/downvotes

*For any* non-author user and any question, the user should be able to have both a like (or downvote) and an approval simultaneously. Toggling a like/downvote should not affect the approval, and vice versa.

**Validates: Requirements 12.6**

### Property 23: Self-voting returns 403

*For any* question author attempting to like, downvote, or approve their own question, the service should return 403 Forbidden.

**Validates: Requirements 10.4, 11.4, 12.3**

### Property 24: Voting point changes match the defined point values

*For any* vote action (like added/removed, downvote added/removed, approval added/removed), the question author's points should change by the correct delta: like ±3, downvote ∓3, approval ±5.

**Validates: Requirements 10.5, 10.6, 11.5, 11.6, 12.4, 12.5**

### Property 25: Auto-hide triggers at net downvotes ≥ 5

*For any* question where `(downvoteCount - likeCount) >= 5` and `isHidden` is currently `false`, the voting service should set `isHidden` to `true` and deduct 10 points from the author.

**Validates: Requirements 11.7**

### Property 26: Challenge creation and validation

*For any* valid challenge submission (reasoning ≤ 500 chars, valid suggestedCorrectOptions), the challenge should be added to the question's challenges array. *For any* reasoning exceeding 500 characters, the service should reject with 400.

**Validates: Requirements 13.1, 13.2**

### Property 27: Challenge resolution at 3 agrees

*For any* unresolved challenge, when the `agreeCount` reaches 3, the challenge should be marked as resolved, the question's `correctOptions` should be updated to match `suggestedCorrectOptions`, `questionType` should be recalculated, and the challenger should receive 7 points.

**Validates: Requirements 13.4, 13.5**

### Property 28: Duplicate challenge agreement returns 409

*For any* user who has already agreed with a challenge, attempting to agree again should return 409 Conflict.

**Validates: Requirements 13.6**

### Property 29: Points floor at zero

*For any* user with points P and any point deduction D where D > P, the resulting points should be 0 (not negative).

**Validates: Requirements 14.2**

### Property 30: Points Engine action-to-delta mapping

*For any* action key in the Points Engine, the delta applied should match the defined values: correct answer +10, add question +2, liked +3, like removed -3, approved +5, approval removed -5, downvoted -3, downvote removed +3, auto-hidden -10, challenge accepted +7, daily streak +1.

**Validates: Requirements 14.3**

### Property 31: Streak update logic

*For any* user with a `lastActiveDate`:
- If `lastActiveDate` is yesterday: streak increments by 1, points increase by 1.
- If `lastActiveDate` is today: streak and points are unchanged.
- If `lastActiveDate` is 2+ days ago or null: streak resets to 1, `lastActiveDate` is set to today.

**Validates: Requirements 15.1, 15.2, 15.3, 15.4**

### Property 32: Profile update validates bio length

*For any* profile update where the bio exceeds 200 characters, the service should reject with 400. *For any* valid update (bio ≤ 200 chars, valid name/collegeName/currentYear), the user record should be updated accordingly.

**Validates: Requirements 16.2, 16.3**

### Property 33: Leaderboard is sorted by points descending

*For any* set of users, the leaderboard endpoint should return users sorted by `points` in descending order, and each entry should include name, collegeName, points, correctAnswers, and questionsAdded.

**Validates: Requirements 17.1, 17.2**

### Property 34: Request body size limit

*For any* JSON request body exceeding 10 kilobytes, the server should reject the request.

**Validates: Requirements 21.3**

### Property 35: Error handler produces consistent JSON responses

*For any* unhandled error in a route handler, the error handler middleware should return a JSON response with `{ error: <message> }` structure and an appropriate HTTP status code. When `NODE_ENV` is `"development"`, the response should also include a `stack` field.

**Validates: Requirements 21.4, 21.5**

### Property 36: Mongoose timestamps on all documents

*For any* newly created document in any collection (User, Question, Answer), the document should have `createdAt` and `updatedAt` fields automatically set.

**Validates: Requirements 22.4**

### Property 37: Frontend auth context round-trip

*For any* successful login or register call through the AuthContext, the JWT token should be stored in localStorage and the context's `isAuthenticated` should be `true` with the correct `user` data. After calling `logout()`, localStorage should not contain the token and `isAuthenticated` should be `false`.

**Validates: Requirements 3.1, 3.5, 20.3**

### Property 38: Unanswered questions appear before answered questions in the feed

*For any* authenticated user requesting the question feed (with or without subject/difficulty filters), the returned list should be partitioned such that all questions the user has not answered appear before all questions the user has answered. Within each partition (unanswered and answered), the secondary sort order (e.g., newest first) should be preserved.

**Validates: Requirements 6.7, 6.8**


## Error Handling

### Backend Error Strategy

The backend uses a centralized error handling approach with a global error handler middleware at the end of the Express middleware chain.

#### Custom Error Class

```javascript
// server/src/utils/AppError.js
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}
```

Services throw `AppError` instances for expected errors (validation failures, auth failures, not found, conflicts). The error handler middleware catches these and formats consistent responses.

#### Error Handler Middleware

```javascript
// server/src/middleware/errorHandler.js
function errorHandler(err, req, res, next) {
  // Mongoose validation error → 400
  // Mongoose duplicate key error (code 11000) → 409
  // AppError → err.statusCode
  // Unknown error → 500

  const response = { error: err.message || 'Internal server error' };
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
  }
  res.status(statusCode).json(response);
}
```

#### Error Response Format

All error responses follow a consistent shape:

```json
{
  "error": "Human-readable error message"
}
```

In development mode, a `stack` field is added.

#### HTTP Status Code Usage

| Status | When Used |
|--------|-----------|
| 400 | Validation errors (missing fields, invalid values, text too long) |
| 401 | Missing/invalid/expired JWT, wrong credentials |
| 403 | Self-voting, deleting another user's question |
| 404 | Non-existent question or user ID |
| 409 | Duplicate email registration, duplicate answer submission, duplicate challenge agreement |
| 429 | Rate limit exceeded on auth endpoints |
| 500 | Unexpected/unhandled errors |

### Frontend Error Handling

- **API Service Interceptor**: The axios response interceptor catches 401 errors globally and triggers logout (token expired/invalid).
- **Component-Level**: Each page component wraps API calls in try/catch, displaying error messages via local state. Form validation errors are shown inline next to the relevant field.
- **Loading States**: Each page tracks a `loading` boolean. While `true`, a `<LoadingSpinner />` is rendered instead of content.
- **Network Errors**: Axios network errors (no response) display a generic "Network error, please try again" message.

### Specific Error Scenarios

| Scenario | Service | Behavior |
|----------|---------|----------|
| Duplicate email registration | AuthService | Catches Mongoose duplicate key error (code 11000), returns 409 |
| Duplicate answer submission | AnswerService | Catches Mongoose duplicate key error on compound index, returns 409 |
| Self-vote attempt | VotingService | Compares `req.user.id` with `question.author`, throws 403 |
| Auto-hide threshold | VotingService | After downvote, checks `(downvoteCount - likeCount) >= 5`, sets `isHidden = true` |
| Challenge resolution | ChallengeService | After agree, checks `agreeCount >= 3`, updates question's correctOptions |
| Points floor | PointsEngine | Uses `$inc` then `$max: { points: 0 }` to prevent negative points |
| Rate limit exceeded | RateLimiter middleware | express-rate-limit returns 429 automatically |

## Testing Strategy

### Testing Framework and Libraries

- **Test Runner**: Jest (both client and server)
- **Property-Based Testing**: [fast-check](https://github.com/dubzzz/fast-check) — a mature, well-maintained PBT library for JavaScript/TypeScript
- **HTTP Testing**: supertest (for Express route integration tests)
- **Frontend Testing**: React Testing Library + Jest (for component and context tests)
- **Database**: mongodb-memory-server (in-memory MongoDB for isolated test runs)

### Dual Testing Approach

Both unit tests and property-based tests are required for comprehensive coverage:

- **Unit tests** verify specific examples, edge cases, integration points, and error conditions. They are concrete and easy to debug.
- **Property-based tests** verify universal properties across randomly generated inputs. They catch edge cases humans wouldn't think of.

Together, they provide complementary coverage: unit tests catch concrete bugs at specific boundaries, property tests verify general correctness across the input space.

### Property-Based Testing Configuration

- Each property test MUST run a minimum of **100 iterations** (fast-check default is 100, which is sufficient).
- Each property test MUST be tagged with a comment referencing the design property.
- Tag format: `// Feature: medgrind-platform, Property {number}: {property_text}`
- Each correctness property from the design document MUST be implemented by a **single** property-based test.
- fast-check arbitraries should be used to generate random valid/invalid inputs (e.g., `fc.string()`, `fc.integer()`, `fc.record()`, custom arbitraries for domain objects).

### Test Organization

```
server/
├── tests/
│   ├── unit/
│   │   ├── pointsEngine.test.js       # Properties 29, 30
│   │   ├── answerCorrectness.test.js   # Property 17
│   │   ├── streakLogic.test.js         # Property 31
│   │   └── errorHandler.test.js        # Property 35
│   ├── property/
│   │   ├── auth.property.test.js       # Properties 1–6
│   │   ├── question.property.test.js   # Properties 9–15, 38
│   │   ├── answer.property.test.js     # Properties 17–19
│   │   ├── voting.property.test.js     # Properties 20–25
│   │   ├── challenge.property.test.js  # Properties 26–28
│   │   ├── user.property.test.js       # Properties 8, 31–33
│   │   └── points.property.test.js     # Properties 29, 30
│   └── integration/
│       ├── auth.integration.test.js
│       ├── questions.integration.test.js
│       ├── answers.integration.test.js
│       ├── voting.integration.test.js
│       └── challenges.integration.test.js
client/
├── src/
│   └── __tests__/
│       ├── AuthContext.test.jsx         # Property 37
│       └── ProtectedRoute.test.jsx     # Example tests for Req 4
```

### Property Test Examples

```javascript
// server/tests/property/points.property.test.js
const fc = require('fast-check');
const { updatePoints, POINT_VALUES } = require('../../src/utils/pointsEngine');

// Feature: medgrind-platform, Property 29: Points floor at zero
test('points never go below zero', () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 100 }),  // initial points
      fc.integer({ min: 1, max: 200 }),  // deduction amount
      (initialPoints, deduction) => {
        // Setup user with initialPoints, apply deduction
        // Assert resulting points >= 0
      }
    ),
    { numRuns: 100 }
  );
});

// Feature: medgrind-platform, Property 30: Points Engine action-to-delta mapping
test('each action maps to the correct point delta', () => {
  fc.assert(
    fc.property(
      fc.constantFrom(...Object.keys(POINT_VALUES)),
      (action) => {
        const expected = {
          CORRECT_ANSWER: 10, ADD_QUESTION: 2,
          QUESTION_LIKED: 3, LIKE_REMOVED: -3,
          QUESTION_APPROVED: 5, APPROVAL_REMOVED: -5,
          QUESTION_DOWNVOTED: -3, DOWNVOTE_REMOVED: 3,
          QUESTION_AUTO_HIDDEN: -10, CHALLENGE_ACCEPTED: 7,
          DAILY_STREAK: 1,
        };
        return POINT_VALUES[action] === expected[action];
      }
    ),
    { numRuns: 100 }
  );
});
```

```javascript
// server/tests/property/answer.property.test.js
const fc = require('fast-check');

// Feature: medgrind-platform, Property 17: Answer correctness is set equality
test('isCorrect equals set equality of selected and correct options', () => {
  const optionArb = fc.subarray(['A', 'B', 'C', 'D'], { minLength: 1 });
  fc.assert(
    fc.property(optionArb, optionArb, (correctOptions, selectedOptions) => {
      const correctSet = new Set(correctOptions);
      const selectedSet = new Set(selectedOptions);
      const expected = correctSet.size === selectedSet.size
        && [...correctSet].every(o => selectedSet.has(o));
      // Call the correctness check function and assert result === expected
    }),
    { numRuns: 100 }
  );
});
```

### Unit Test Focus Areas

Unit tests should cover:
- **Edge cases**: Empty strings, boundary values (password exactly 6 chars, bio exactly 200 chars, year exactly 1 and 6)
- **Specific examples**: Known question/answer combinations, specific voting sequences
- **Error conditions**: Malformed ObjectIds, missing auth headers, invalid JSON
- **Integration points**: Middleware chain behavior, database index enforcement (duplicate key errors)
- **Frontend**: Route rendering, context state transitions, form validation display

### Test Execution

```bash
# Run all server tests
cd server && npx jest --run

# Run only property tests
cd server && npx jest --testPathPattern=property --run

# Run all client tests
cd client && npx jest --run
```
