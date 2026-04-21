# MedGrind v2 — API Playbook

Base URL: `http://localhost:5000/api` (dev) or `https://your-app.onrender.com/api` (prod)

All protected endpoints require:
```
Authorization: Bearer <Firebase ID Token>
```

---

## Health

### GET /health
No auth required.
```json
{ "status": "ok", "env": "development", "timestamp": "2026-04-21T10:00:00.000Z" }
```

---

## Auth

### POST /api/auth/check-profile
Check if Firebase user has a profile in our DB. Call immediately after Firebase sign-in.

**Body:**
```json
{ "firebaseUid": "uid123" }
```
**Response:**
```json
{ "exists": true, "user": { "_id": "...", "name": "...", ... } }
```

---

### POST /api/auth/register
Create profile after Firebase sign-in. Idempotent — returns existing profile if already set up.

**Body:**
```json
{
  "firebaseUid": "uid123",
  "name": "Priya Sharma",
  "email": "priya@example.com",
  "collegeName": "AIIMS Delhi",
  "currentYear": 3,
  "avatarUrl": "https://..."   // optional
}
```
**Response 201:**
```json
{ "user": { "_id": "...", "name": "Priya Sharma", "role": "user", ... } }
```

---

### GET /api/auth/me *(protected)*
Returns the current authenticated user's full profile.

**Response:**
```json
{ "user": { "_id": "...", "name": "...", "role": "user", "points": 42, ... } }
```

---

## Questions

### GET /api/questions *(protected)*
Get paginated question feed. Unanswered questions appear before answered ones.

**Query params:**
| Param | Type | Default | Description |
|---|---|---|---|
| page | number | 1 | Page number |
| limit | number | 8 | Items per page (max 50) |
| subject | string | — | Filter by subject |
| difficulty | string | — | Easy / Medium / Hard |
| sortBy | string | newest | newest / oldest / mostLiked / mostAttempted |

**Response:**
```json
{
  "questions": [ { "_id": "...", "questionText": "...", "options": {...}, "correctOptions": ["A"], ... } ],
  "total": 142,
  "page": 1,
  "limit": 8
}
```

---

### POST /api/questions *(protected)*
Create a new question.

**Body:**
```json
{
  "questionText": "Which nerve is damaged in wrist drop?",
  "options": { "A": "Ulnar", "B": "Radial", "C": "Median", "D": "Musculocutaneous" },
  "correctOptions": ["B"],
  "subject": "Anatomy",
  "difficulty": "Easy",
  "explanation": "The radial nerve innervates the extensor compartment..."
}
```
**Response 201:** `{ "question": { ... } }`

---

### GET /api/questions/challenged *(protected)*
List questions with unresolved community challenges.

---

### GET /api/questions/:id *(protected)*
Get a single question with full details.

---

### DELETE /api/questions/:id *(protected)*
Delete own question (author only). Returns 403 if not the author.

---

### POST /api/questions/:id/answer *(protected)*
Submit an answer. Returns 409 if already answered.

**Body:** `{ "selectedOptions": ["B"] }`

**Response:**
```json
{ "isCorrect": true, "correctOptions": ["B"], "pointsEarned": 10 }
```

---

### POST /api/questions/:id/like *(protected)*
Toggle like. Returns 403 for self-vote.

**Response:** `{ "question": { "likeCount": 5, "likes": [...], ... } }`

### POST /api/questions/:id/downvote *(protected)*
Toggle downvote (mutually exclusive with like).

### POST /api/questions/:id/approve *(protected)*
Toggle approval (independent of like/downvote).

---

### POST /api/questions/:id/challenge *(protected)*
Submit a challenge to a question's correct answer.

**Body:**
```json
{
  "reasoning": "According to Harrison's, option C is also correct because...",
  "suggestedCorrectOptions": ["B", "C"]
}
```

### POST /api/questions/:id/challenge/:challengeId/agree *(protected)*
Agree with a challenge. At 3 agrees, challenge auto-resolves and updates `correctOptions`.

---

## Comments (Discussion)

### GET /api/questions/:id/comments *(protected)*
Get comments for a question. Ordered oldest-first.

**Query:** `page`, `limit` (default 20)

**Response:**
```json
{
  "comments": [
    { "_id": "...", "text": "Good question!", "author": { "name": "...", "role": "user" }, "createdAt": "..." }
  ],
  "total": 7,
  "page": 1,
  "limit": 20
}
```

---

### POST /api/questions/:id/comments *(protected)*
Post a comment.

**Body:** `{ "text": "I think option B is correct because..." }`

**Response 201:** `{ "comment": { ... } }`

---

### DELETE /api/questions/:id/comments/:commentId *(protected)*
Delete a comment. Author or admin only. Returns 403 otherwise.

**Response:** `{ "message": "Comment deleted" }`

---

## Users

### GET /api/users/leaderboard *(protected)*
Top users by points.

**Query:** `limit` (default 50, max 100)

**Response:** `{ "users": [ { "name": "...", "points": 420, "correctAnswers": 38, ... } ] }`

---

### PUT /api/users/profile *(protected)*
Update own profile.

**Body (all optional):**
```json
{ "name": "...", "collegeName": "...", "currentYear": 4, "bio": "...", "avatarUrl": "..." }
```

---

### GET /api/users/:id *(protected)*
Get any user's public profile.

---

## Scores (Public Doc)

### GET /api/scores *(protected)*
Get current scoring rules (readable by all authenticated users).

**Response:**
```json
{
  "config": {
    "points": { "CORRECT_ANSWER": 10, "ADD_QUESTION": 2, ... },
    "descriptions": { "CORRECT_ANSWER": "Awarded when you answer a question correctly", ... }
  }
}
```

---

## Admin *(admin role required for all)*

### GET /api/admin/users
List all users with pagination.

**Query:** `page`, `limit`

**Response:** `{ "users": [...], "total": 87 }`

---

### POST /api/admin/users/:userId/block
Block a user. Returns 400 if blocking self.

**Body:** `{ "reason": "Spam" }` (optional)

### POST /api/admin/users/:userId/unblock
Unblock a user.

### PUT /api/admin/users/:userId/role
Change user role.

**Body:** `{ "role": "admin" }` or `{ "role": "user" }`

---

### GET /api/admin/questions
List all questions (including hidden).

**Query:** `page`, `limit`, `subject`, `difficulty`, `hidden` (true/false)

---

### PUT /api/admin/questions/:questionId
Edit a question.

**Body (any subset):**
```json
{
  "questionText": "...",
  "subject": "Anatomy",
  "difficulty": "Hard",
  "correctOptions": ["A", "C"],
  "explanation": "..."
}
```

### DELETE /api/admin/questions/:questionId
Permanently delete a question.

### POST /api/admin/questions/:questionId/toggle-hidden
Toggle `isHidden` flag.

---

### GET /api/admin/score-config
Get full score config document.

### PUT /api/admin/score-config
Update point values and/or descriptions.

**Body:**
```json
{
  "points": {
    "CORRECT_ANSWER": 15,
    "ADD_QUESTION": 3
  },
  "descriptions": {
    "CORRECT_ANSWER": "Updated description..."
  }
}
```

---

## HTTP Status Codes

| Code | Meaning |
|---|---|
| 200 | OK |
| 201 | Created |
| 400 | Bad request / validation error |
| 401 | Missing or invalid Firebase token |
| 403 | Forbidden (wrong role, self-vote, blocked user) |
| 404 | Resource not found |
| 409 | Conflict (duplicate answer, duplicate agree) |
| 429 | Rate limit exceeded |
| 500 | Internal server error |

## Error Response Shape

```json
{ "error": "Human-readable message" }
```

In development mode, also includes `"stack": "..."`.
