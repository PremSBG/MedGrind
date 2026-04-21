# Design Document: MedGrind Refactor

## Overview

This design covers three interconnected enhancements to the MedGrind platform:

1. **Repository/DAO Layer**: Introduce `UserRepository`, `QuestionRepository`, and `AnswerRepository` classes between the service layer and Mongoose models. Each repository encapsulates all database operations for its model, accepts the Mongoose model as a constructor dependency (enabling mock substitution in tests), and exposes a clean interface that services call instead of using Mongoose directly.

2. **Challenge UX Redesign**: Replace the current "agree" mechanism with a vote-based system. The challenge subdocument gains `votes` and `voteCount` fields. The frontend gets an inline challenge button on the question detail page and a new `/questions/challenged` page showing questions with high challenge counts, with suggestions grouped by option combination and per-group vote counts. Auto-resolution triggers when a suggestion reaches the configurable `RESOLUTION_THRESHOLD` (default 10) votes.

3. **Constants Extraction**: Centralize all magic numbers into `server/src/config/constants.js` and `client/src/config/constants.js`. Every module that currently hardcodes point values, thresholds, field limits, pagination defaults, rate-limit windows, or enum arrays will import from these files instead.

### Key Design Decisions

1. **Repository as plain classes (not abstract interfaces)**: JavaScript lacks interfaces, so each repository is a concrete class that receives its Mongoose model via constructor injection. For testing, services receive a mock/stub object with the same method signatures. This is simpler than a formal interface pattern and sufficient for the project's scale.

2. **Votes replace agrees on challenge subdocuments**: The existing `agrees` array and `agreeCount` are replaced by `votes` and `voteCount`. This is a breaking schema change but aligns the data model with the new UX where users vote on suggestions rather than "agreeing" with a specific challenge.

3. **Grouped suggestion voting on the frontend**: The `ChallengedQuestionsPage` groups challenges by their `suggestedCorrectOptions` combination (sorted, joined as a string key). Vote counts are summed across all challenges sharing the same combination. When a user votes, the backend records the vote on a specific challenge entry, but the frontend displays the aggregate.

4. **Resolution threshold raised from 3 to 10**: The current system resolves at 3 agrees. The new system defaults to 10 votes, reflecting the shift from individual challenge agreement to community-wide suggestion voting. This is configurable via `Backend_Constants.RESOLUTION_THRESHOLD`.

5. **Single constants file per tier**: One `constants.js` for backend, one for frontend. No nested config objects — flat named exports grouped by category with JSDoc comments.

## Architecture

### Updated Backend Layer Diagram

```mermaid
graph LR
    Routes["Routes<br/>URL mapping,<br/>middleware binding"] --> Controllers["Controllers<br/>Request parsing,<br/>response formatting"]
    Controllers --> Services["Services<br/>Business logic,<br/>validation"]
    Services --> Repositories["Repositories<br/>DB operations,<br/>query building"]
    Repositories --> Models["Models<br/>Mongoose schemas"]
    Services --> PointsEngine["Points Engine<br/>(uses UserRepository)"]
    PointsEngine --> Repositories
```

The new **Repository** layer sits between Services and Models. Services no longer import Mongoose models directly. The Points Engine also uses `UserRepository` instead of the `User` model.

### New Directory Structure (backend additions)

```
server/src/
├── repositories/
│   ├── userRepository.js
│   ├── questionRepository.js
│   └── answerRepository.js
├── config/
│   ├── index.js              # (existing) env config
│   └── constants.js           # NEW: all magic numbers
```

### New Directory Structure (frontend additions)

```
client/src/
├── config/
│   └── constants.js           # NEW: frontend constants
├── pages/
│   └── ChallengedQuestionsPage.jsx  # NEW
```

### Updated Frontend Route Map

```mermaid
graph TB
    Router[React Router v6] --> Login["/  → LoginPage"]
    Router --> Register["/register → RegisterPage"]
    Router --> Feed["/questions → QuestionFeedPage"]
    Router --> Create["/questions/new → CreateQuestionPage"]
    Router --> Challenged["/questions/challenged → ChallengedQuestionsPage"]
    Router --> Detail["/questions/:id → QuestionDetailPage"]
    Router --> Profile["/profile/:userId → ProfilePage"]
    Router --> EditProfile["/profile/edit → EditProfilePage"]
    Router --> Leaderboard["/leaderboard → LeaderboardPage"]

    style Challenged fill:#fef3c7,stroke:#f59e0b
```

The `/questions/challenged` route is new (highlighted). It must be defined before `/questions/:id` in the route list to avoid the `:id` param capturing "challenged" as an ID.

## Components and Interfaces

### Repository Interfaces

#### UserRepository

```javascript
// server/src/repositories/userRepository.js
class UserRepository {
  constructor(UserModel) { this.Model = UserModel; }

  async findById(id, selectFields)          // returns User doc or null
  async findByEmail(email)                  // returns User doc or null
  async create(data)                        // returns created User doc
  async updateById(id, updateFields)        // returns updated User doc or null
  async findLeaderboard(limit, selectFields, sortBy) // returns array of User docs
  async incrementFields(id, incObj)         // atomic $inc, returns updated doc
  async atomicPointsUpdate(id, delta)       // $inc points + floor-of-zero enforcement
}
```

#### QuestionRepository

```javascript
// server/src/repositories/questionRepository.js
class QuestionRepository {
  constructor(QuestionModel) { this.Model = QuestionModel; }

  async findById(id)                        // returns Question doc or null
  async findByIdWithPopulate(id, populates) // returns populated Question doc or null
  async create(data)                        // returns created Question doc
  async deleteById(id)                      // deletes and returns deleted doc or null
  async updateById(id, update, options)     // returns updated Question doc or null
  async findWithFilters({ subject, difficulty, sortBy, page, limit }, userId)
                                            // aggregation pipeline, returns { questions, total }
  async addChallenge(questionId, challengeData)       // pushes subdoc, returns new challenge
  async findChallengeById(questionId, challengeId)    // returns { question, challenge } or null
  async updateChallenge(questionId, challengeId, update) // updates subdoc fields
  async findChallengedQuestions(threshold)             // returns questions with challenges.length >= threshold
  async save(doc)                           // calls doc.save(), returns saved doc
}
```

#### AnswerRepository

```javascript
// server/src/repositories/answerRepository.js
class AnswerRepository {
  constructor(AnswerModel) { this.Model = AnswerModel; }

  async create(data)                        // returns created Answer doc (throws on dup key)
  async findByUserAndQuestion(userId, questionId) // returns Answer doc or null
}
```

### Updated Service Signatures

Services receive repository instances. The module-level wiring creates default instances with real Mongoose models, but tests can pass mocks.

```javascript
// server/src/services/questionService.js (updated)
const { QuestionRepository } = require('../repositories/questionRepository');
const { UserRepository } = require('../repositories/userRepository');
const { updatePoints } = require('../utils/pointsEngine');
const { ALLOWED_SUBJECTS, DIFFICULTY_LEVELS, ... } = require('../config/constants');

// Default instances (used by controllers)
const questionRepo = new QuestionRepository(require('../models/Question'));
const userRepo = new UserRepository(require('../models/User'));

const createQuestion = async (data, userId, { questionRepository, userRepository } = {}) => {
  const qRepo = questionRepository || questionRepo;
  const uRepo = userRepository || userRepo;
  // ... business logic using qRepo.create(), uRepo.incrementFields(), etc.
};
```

This pattern — default instances at module level, optional injection via an options object — keeps the existing controller code unchanged while enabling test injection.

### Updated API Endpoints

New and modified endpoints (additions in bold):

| Method | Path | Auth | Controller | Description |
|--------|------|------|------------|-------------|
| **GET** | **`/api/questions/challenged`** | Yes | QuestionController.getChallengedQuestions | Get questions with challenge count ≥ threshold |
| POST | `/api/questions/:id/challenge` | Yes | ChallengeController.createChallenge | Submit challenge (unchanged API, updated internals) |
| **POST** | **`/api/questions/:id/challenge/:challengeId/vote`** | Yes | ChallengeController.voteChallenge | Vote on a challenge suggestion |

The existing `POST /api/questions/:id/challenge/:challengeId/agree` endpoint is replaced by the new `/vote` endpoint.

### Frontend Component Changes

#### Navbar (updated)

Add "Challenged" link between "Add Question" and "Leaderboard":

```jsx
<Link to="/questions/challenged" className="text-gray-600 hover:text-indigo-600">Challenged</Link>
```

#### QuestionDetailPage — Inline Challenge Button

The existing challenge section (separate form with textarea + checkboxes) is replaced by a streamlined inline button:

- Default state: "Challenge" button (gray outline)
- On first click: button turns amber, dropdown appears with A/B/C/D checkboxes
- On confirm: POST to challenge endpoint, button text changes to "Challenged" (amber, solid)
- If already challenged: clicking shows tooltip "Already challenged"

The reasoning field is removed from the inline flow. The challenge now only requires selecting suggested correct options. (The `reasoning` field on the schema becomes optional with a default of `''`.)

#### ChallengedQuestionsPage (new)

```jsx
// client/src/pages/ChallengedQuestionsPage.jsx
// Fetches GET /api/questions/challenged
// For each question:
//   - Displays question text, options A-D, current correct answer
//   - Groups challenges by suggestedCorrectOptions combo
//   - Shows each group as a clickable card: "A,C — 7 votes"
//   - Clicking a group sends POST /api/questions/:id/challenge/:challengeId/vote
//   - Updates vote count optimistically
```

### Constants File Structures

#### Backend Constants

```javascript
// server/src/config/constants.js

// === Point Values ===
const POINTS = {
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

// === Thresholds ===
const AUTO_HIDE_NET_DOWNVOTES = 5;
const CHALLENGE_THRESHOLD = 5;
const RESOLUTION_THRESHOLD = 10;

// === Pagination ===
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 50;
const LEADERBOARD_DEFAULT_LIMIT = 50;
const LEADERBOARD_MAX_LIMIT = 100;

// === Rate Limiting ===
const AUTH_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 900000
const AUTH_RATE_LIMIT_MAX = 20;

// === Security ===
const BCRYPT_SALT_ROUNDS = 10;
const JWT_EXPIRY = '7d';

// === Field Limits ===
const MAX_QUESTION_TEXT_LENGTH = 1000;
const MAX_OPTION_TEXT_LENGTH = 300;
const MAX_EXPLANATION_LENGTH = 500;
const MAX_CHALLENGE_REASONING_LENGTH = 500;
const MAX_BIO_LENGTH = 200;

// === Enums ===
const ALLOWED_SUBJECTS = [
  'Anatomy', 'Physiology', 'Biochemistry', 'Pathology',
  'Pharmacology', 'Microbiology', 'Forensic Medicine',
  'Community Medicine', 'Medicine', 'Surgery',
  'Obstetrics & Gynecology', 'Pediatrics', 'Ophthalmology',
  'ENT', 'Orthopedics', 'Dermatology', 'Psychiatry',
  'Radiology', 'Anesthesiology', 'Other',
];
const DIFFICULTY_LEVELS = ['Easy', 'Medium', 'Hard'];
const OPTION_KEYS = ['A', 'B', 'C', 'D'];

module.exports = {
  POINTS, AUTO_HIDE_NET_DOWNVOTES, CHALLENGE_THRESHOLD, RESOLUTION_THRESHOLD,
  DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, LEADERBOARD_DEFAULT_LIMIT, LEADERBOARD_MAX_LIMIT,
  AUTH_RATE_LIMIT_WINDOW_MS, AUTH_RATE_LIMIT_MAX,
  BCRYPT_SALT_ROUNDS, JWT_EXPIRY,
  MAX_QUESTION_TEXT_LENGTH, MAX_OPTION_TEXT_LENGTH, MAX_EXPLANATION_LENGTH,
  MAX_CHALLENGE_REASONING_LENGTH, MAX_BIO_LENGTH,
  ALLOWED_SUBJECTS, DIFFICULTY_LEVELS, OPTION_KEYS,
};
```

#### Frontend Constants

```javascript
// client/src/config/constants.js

export const DEFAULT_PAGE_SIZE = 10;

export const ALLOWED_SUBJECTS = [
  'Anatomy', 'Physiology', 'Biochemistry', 'Pathology',
  'Pharmacology', 'Microbiology', 'Forensic Medicine',
  'Community Medicine', 'Medicine', 'Surgery',
  'Obstetrics & Gynecology', 'Pediatrics', 'Ophthalmology',
  'ENT', 'Orthopedics', 'Dermatology', 'Psychiatry',
  'Radiology', 'Anesthesiology', 'Other',
];

export const DIFFICULTY_LEVELS = ['Easy', 'Medium', 'Hard'];

export const OPTION_KEYS = ['A', 'B', 'C', 'D'];

export const DIFFICULTY_COLORS = {
  Easy: 'bg-green-100 text-green-700',
  Medium: 'bg-yellow-100 text-yellow-700',
  Hard: 'bg-red-100 text-red-700',
};
```

## Data Models

### Updated Challenge Subdocument Schema

The challenge subdocument is updated to replace `agrees`/`agreeCount` with `votes`/`voteCount`:

```javascript
const challengeSubSchema = new mongoose.Schema({
  user:                    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reasoning:               { type: String, default: '', maxlength: 500 },
  suggestedCorrectOptions: [{ type: String, enum: ['A', 'B', 'C', 'D'] }],
  votes:                   [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  voteCount:               { type: Number, default: 0 },
  resolved:                { type: Boolean, default: false },
}, { timestamps: true });
```

Changes from current schema:
- `agrees` → `votes` (renamed to match new UX terminology)
- `agreeCount` → `voteCount` (renamed)
- `reasoning` becomes optional (default `''`) since the inline challenge button doesn't require it

### Updated Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ QUESTION : authors
    USER ||--o{ ANSWER : submits
    QUESTION ||--o{ ANSWER : receives
    QUESTION ||--o{ CHALLENGE : has
    USER ||--o{ CHALLENGE : creates
    USER ||--o{ CHALLENGE : votes_on

    CHALLENGE {
        ObjectId _id
        ObjectId user
        String reasoning
        Array suggestedCorrectOptions
        Array votes
        Number voteCount
        Boolean resolved
    }
```

The User, Question, and Answer schemas remain unchanged. Only the embedded Challenge subdocument changes.

### Challenged Questions Query

The `QuestionRepository.findChallengedQuestions(threshold)` method uses an aggregation pipeline:

```javascript
async findChallengedQuestions(threshold) {
  return this.Model.aggregate([
    { $match: { isHidden: false } },
    { $addFields: { challengeCount: { $size: '$challenges' } } },
    { $match: { challengeCount: { $gte: threshold } } },
    { $sort: { challengeCount: -1, createdAt: -1 } },
  ]).then(docs => this.Model.populate(docs, [
    { path: 'author', select: 'name collegeName' },
    { path: 'challenges.user', select: 'name' },
  ]));
}
```



## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Repository classes expose all required methods

*For any* repository class (UserRepository, QuestionRepository, AnswerRepository) instantiated with a mock model, the instance should have all specified methods as functions. Specifically: UserRepository must have `findById`, `findByEmail`, `create`, `updateById`, `findLeaderboard`, `incrementFields`, `atomicPointsUpdate`; QuestionRepository must have `findById`, `findByIdWithPopulate`, `create`, `deleteById`, `updateById`, `findWithFilters`, `addChallenge`, `findChallengeById`, `updateChallenge`, `findChallengedQuestions`, `save`; AnswerRepository must have `create`, `findByUserAndQuestion`.

**Validates: Requirements 1.1, 2.1, 2.2, 3.1**

### Property 2: Repository methods delegate to the injected model

*For any* repository instance constructed with a mock model object, calling a repository method should invoke the corresponding method on the injected mock model (e.g., `UserRepository.findById(id)` calls `Model.findById(id)`, `AnswerRepository.create(data)` calls `Model.create(data)`). This ensures the constructor injection enables full substitution for testing.

**Validates: Requirements 1.4, 2.4, 3.3**

### Property 3: Refactored services produce identical results

*For any* valid request to an existing API endpoint (auth, questions, answers, voting, challenges, users), the refactored service layer using repositories should produce the same response body and HTTP status code as the original service layer using direct Mongoose calls.

**Validates: Requirements 4.4**

### Property 4: Challenged questions filtering by threshold

*For any* set of questions with varying numbers of challenge entries and any positive integer threshold, `QuestionRepository.findChallengedQuestions(threshold)` should return exactly those non-hidden questions where `challenges.length >= threshold`, and no questions where `challenges.length < threshold`.

**Validates: Requirements 7.1, 12.2**

### Property 5: Challenge suggestion grouping and vote aggregation

*For any* array of challenge subdocuments on a question, grouping by the sorted `suggestedCorrectOptions` combination and summing `voteCount` for each group should produce a mapping where each key is a unique sorted option combination string (e.g., "A,C") and each value is the total votes across all challenges sharing that combination.

**Validates: Requirements 6.5, 8.3, 12.3**

### Property 6: Vote recording and duplicate prevention

*For any* authenticated user and any unresolved challenge, voting for the first time should add the user's ID to the challenge's `votes` array and increment `voteCount` by 1. *For any* user who has already voted on that challenge, a second vote attempt should be rejected with a 409 Conflict status, and the `votes` array and `voteCount` should remain unchanged.

**Validates: Requirements 8.1, 8.2**

### Property 7: Auto-resolution triggers at vote threshold and updates question state

*For any* question with an unresolved challenge, when a vote causes the total vote count for a suggestion group (challenges sharing the same `suggestedCorrectOptions`) to reach or exceed `RESOLUTION_THRESHOLD`, the system should: (a) update the question's `correctOptions` to match the winning suggestion, (b) mark all challenges with that `suggestedCorrectOptions` combination as `resolved: true`, (c) set `questionType` to `"single"` if the new `correctOptions` has length 1, or `"multiple"` otherwise, and (d) award `CHALLENGE_ACCEPTED` points to the user who first submitted the winning suggestion.

**Validates: Requirements 9.1, 9.2, 9.3, 9.4**

### Property 8: Voting on resolved challenges returns 400

*For any* question where a challenge has already been resolved, attempting to vote on any challenge suggestion for that question should return a 400 Bad Request status.

**Validates: Requirements 9.6**

### Property 9: Challenged questions response includes required fields

*For any* question returned by the `GET /api/questions/challenged` endpoint, the response should include the question data (questionText, options, subject, difficulty), the current `correctOptions`, and all challenge entries each containing `suggestedCorrectOptions`, `voteCount`, and `user` information.

**Validates: Requirements 7.2**

### Property 10: Challenged questions page renders all required information

*For any* challenged question data object containing questionText, options (A–D), and correctOptions, the rendered `ChallengedQuestionsPage` component should display the question text, all four option values, and the current correct answer labels.

**Validates: Requirements 6.4**

### Property 11: Question type derivation after challenge resolution

*For any* challenge resolution that updates `correctOptions`, the resulting `questionType` should be `"single"` if and only if the new `correctOptions` array has exactly 1 element, and `"multiple"` if and only if it has more than 1 element.

**Validates: Requirements 9.3**

## Error Handling

### Updated Error Scenarios

The refactoring introduces new error scenarios while preserving all existing ones:

| Scenario | Service/Layer | HTTP Status | Behavior |
|----------|--------------|-------------|----------|
| Vote on already-voted challenge | ChallengeService | 409 | User already in challenge's `votes` array |
| Vote on resolved question's challenges | ChallengeService | 400 | Any challenge on the question has `resolved: true` |
| Challenge submission without options | ChallengeService | 400 | `suggestedCorrectOptions` is empty or missing |
| Invalid challenge ID | ChallengeService | 404 | Challenge subdocument not found in question |
| Repository receives invalid ID format | Repository layer | 400 | Mongoose CastError caught by error handler |

### Repository Layer Error Handling

Repositories do not catch or transform errors — they let Mongoose errors (validation, cast, duplicate key) propagate up to the service layer and ultimately to the global error handler. This keeps repositories thin and predictable.

Services continue to throw `AppError` instances for business logic errors (authorization, conflict, not found). The error handler middleware remains unchanged.

### Frontend Error Handling Updates

- **ChallengedQuestionsPage**: Wraps the `GET /api/questions/challenged` call in try/catch, displays error via local state. Shows loading spinner during fetch.
- **Inline Challenge Button**: On 409 (already challenged), shows "Already challenged" tooltip. On other errors, displays the server error message below the button.
- **Vote on Suggestion**: On 409 (already voted), shows "Already voted" inline message. On 400 (resolved), shows "This challenge has been resolved" message.

## Testing Strategy

### Testing Framework and Libraries

- **Test Runner**: Jest (both client and server)
- **Property-Based Testing**: [fast-check](https://github.com/dubzzz/fast-check)
- **HTTP Testing**: supertest (for Express route integration tests)
- **Frontend Testing**: React Testing Library + Jest
- **Database**: mongodb-memory-server (for integration tests)

### How the Repository Layer Enables Mock Testing

The primary testing benefit of the repository layer is that services can be tested in complete isolation from MongoDB:

```javascript
// Example: testing challengeService with mock repositories
const mockQuestionRepo = {
  findById: jest.fn(),
  save: jest.fn(),
  findChallengeById: jest.fn(),
  // ... other methods as needed
};

const mockUserRepo = {
  atomicPointsUpdate: jest.fn(),
};

// Pass mocks to service function
const result = await voteChallenge(questionId, challengeId, userId, {
  questionRepository: mockQuestionRepo,
  userRepository: mockUserRepo,
});

// Assert service logic without touching the database
expect(mockQuestionRepo.findById).toHaveBeenCalledWith(questionId);
```

This eliminates the need for `mongodb-memory-server` in unit tests and makes tests faster and more deterministic.

### Dual Testing Approach

- **Unit tests**: Verify specific examples, edge cases, and error conditions. Use mock repositories.
- **Property-based tests**: Verify universal properties across randomly generated inputs. Use mock repositories for service-level properties; use real repositories with mongodb-memory-server for repository-level integration properties.

### Property-Based Testing Configuration

- Each property test MUST run a minimum of **100 iterations**.
- Each property test MUST be tagged with a comment referencing the design property.
- Tag format: `// Feature: medgrind-refactor, Property {number}: {property_text}`
- Each correctness property MUST be implemented by a **single** property-based test.
- fast-check arbitraries should generate random challenge data, user IDs, option combinations, and threshold values.

### Test Organization

```
server/
├── tests/
│   ├── unit/
│   │   ├── repositories/
│   │   │   ├── userRepository.test.js        # Property 1, 2
│   │   │   ├── questionRepository.test.js    # Property 1, 2
│   │   │   └── answerRepository.test.js      # Property 1, 2
│   │   ├── services/
│   │   │   ├── challengeService.test.js      # Properties 6, 7, 8
│   │   │   └── questionService.test.js       # Property 3
│   │   └── constants.test.js                 # Example tests for Req 10
│   ├── property/
│   │   ├── repository.property.test.js       # Properties 1, 2
│   │   ├── challenge.property.test.js        # Properties 5, 6, 7, 8, 11
│   │   ├── challengedQuestions.property.test.js # Property 4
│   │   └── serviceEquivalence.property.test.js  # Property 3
│   └── integration/
│       ├── challengedQuestions.integration.test.js
│       └── challengeVoting.integration.test.js
client/
├── src/
│   └── __tests__/
│       ├── constants.test.js                 # Example tests for Req 11
│       ├── ChallengedQuestionsPage.test.jsx  # Properties 5, 10
│       └── challengeGrouping.test.js         # Property 5 (pure logic)
```

### Property Test Examples

```javascript
// server/tests/property/challenge.property.test.js
const fc = require('fast-check');

// Feature: medgrind-refactor, Property 5: Challenge suggestion grouping and vote aggregation
test('grouping challenges by suggestedCorrectOptions sums voteCount correctly', () => {
  const challengeArb = fc.record({
    suggestedCorrectOptions: fc.subarray(['A', 'B', 'C', 'D'], { minLength: 1 }),
    voteCount: fc.integer({ min: 0, max: 100 }),
  });

  fc.assert(
    fc.property(fc.array(challengeArb, { minLength: 0, maxLength: 20 }), (challenges) => {
      // Group by sorted options key
      const groups = {};
      for (const c of challenges) {
        const key = [...c.suggestedCorrectOptions].sort().join(',');
        groups[key] = (groups[key] || 0) + c.voteCount;
      }
      // Verify each group total is the sum of matching challenges
      for (const c of challenges) {
        const key = [...c.suggestedCorrectOptions].sort().join(',');
        const matching = challenges.filter(
          x => [...x.suggestedCorrectOptions].sort().join(',') === key
        );
        const expectedTotal = matching.reduce((sum, x) => sum + x.voteCount, 0);
        if (groups[key] !== expectedTotal) return false;
      }
      return true;
    }),
    { numRuns: 100 }
  );
});

// Feature: medgrind-refactor, Property 6: Vote recording and duplicate prevention
test('first vote succeeds, second vote is rejected', () => {
  const userIdArb = fc.hexaString({ minLength: 24, maxLength: 24 });

  fc.assert(
    fc.property(userIdArb, (userId) => {
      // Simulate a challenge with empty votes
      const challenge = { votes: [], voteCount: 0 };

      // First vote
      if (!challenge.votes.includes(userId)) {
        challenge.votes.push(userId);
        challenge.voteCount += 1;
      }
      if (challenge.voteCount !== 1) return false;
      if (!challenge.votes.includes(userId)) return false;

      // Second vote attempt — should be rejected
      const isDuplicate = challenge.votes.includes(userId);
      return isDuplicate === true;
    }),
    { numRuns: 100 }
  );
});
```

### Unit Test Focus Areas

- **Repository method existence**: Verify all required methods exist on each repository class
- **Constants values**: Verify all expected constants are exported with correct values
- **Challenge vote edge cases**: Empty votes array, vote at exactly threshold, vote on resolved challenge
- **Grouping logic**: Empty challenges array, single challenge, multiple challenges with same/different options
- **Frontend components**: ChallengedQuestionsPage renders correctly with mock data, inline challenge button state transitions
