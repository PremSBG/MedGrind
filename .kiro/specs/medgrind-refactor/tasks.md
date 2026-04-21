# Implementation Plan: MedGrind Refactor

## Overview

Refactor the MedGrind platform in phases: extract constants, introduce a repository layer, refactor services to use repositories, update the challenge model schema, add new backend endpoints, redesign the challenge UX on the frontend, and add the new Challenged Questions page. Each phase builds on the previous one.

## Tasks

- [x] 1. Create backend and frontend constants files
  - [x] 1.1 Create `server/src/config/constants.js` with all backend constants
    - Define POINTS object with all point values (CORRECT_ANSWER: 10, ADD_QUESTION: 2, QUESTION_LIKED: 3, LIKE_REMOVED: -3, QUESTION_APPROVED: 5, APPROVAL_REMOVED: -5, QUESTION_DOWNVOTED: -3, DOWNVOTE_REMOVED: 3, QUESTION_AUTO_HIDDEN: -10, CHALLENGE_ACCEPTED: 7, DAILY_STREAK: 1)
    - Define thresholds: AUTO_HIDE_NET_DOWNVOTES (5), CHALLENGE_THRESHOLD (5), RESOLUTION_THRESHOLD (10)
    - Define pagination: DEFAULT_PAGE_SIZE (10), MAX_PAGE_SIZE (50), LEADERBOARD_DEFAULT_LIMIT (50), LEADERBOARD_MAX_LIMIT (100)
    - Define rate limiting: AUTH_RATE_LIMIT_WINDOW_MS (900000), AUTH_RATE_LIMIT_MAX (20)
    - Define security: BCRYPT_SALT_ROUNDS (10), JWT_EXPIRY ('7d')
    - Define field limits: MAX_QUESTION_TEXT_LENGTH (1000), MAX_OPTION_TEXT_LENGTH (300), MAX_EXPLANATION_LENGTH (500), MAX_CHALLENGE_REASONING_LENGTH (500), MAX_BIO_LENGTH (200)
    - Define enums: ALLOWED_SUBJECTS, DIFFICULTY_LEVELS, OPTION_KEYS
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8_

  - [x] 1.2 Create `client/src/config/constants.js` with all frontend constants
    - Export DEFAULT_PAGE_SIZE (10)
    - Export ALLOWED_SUBJECTS array matching backend
    - Export DIFFICULTY_LEVELS as ['Easy', 'Medium', 'Hard']
    - Export OPTION_KEYS as ['A', 'B', 'C', 'D']
    - Export DIFFICULTY_COLORS mapping each difficulty to Tailwind classes
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

  - [x] 1.3 Update all backend modules to import from `server/src/config/constants.js`
    - Update `server/src/utils/pointsEngine.js`: replace inline POINT_VALUES with import of POINTS from constants
    - Update `server/src/services/votingService.js`: import AUTO_HIDE_NET_DOWNVOTES from constants, replace hardcoded `5`
    - Update `server/src/services/questionService.js`: import ALLOWED_SUBJECTS, DIFFICULTY_LEVELS, OPTION_KEYS, MAX_QUESTION_TEXT_LENGTH, MAX_OPTION_TEXT_LENGTH, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE from constants; remove local hardcoded values
    - Update `server/src/services/challengeService.js`: import MAX_CHALLENGE_REASONING_LENGTH, OPTION_KEYS from constants
    - Update `server/src/services/userService.js`: import MAX_BIO_LENGTH, LEADERBOARD_DEFAULT_LIMIT, LEADERBOARD_MAX_LIMIT from constants
    - Update `server/src/services/authService.js`: import JWT_EXPIRY from constants, replace hardcoded '7d'
    - Update `server/src/middleware/rateLimiter.js`: import AUTH_RATE_LIMIT_WINDOW_MS, AUTH_RATE_LIMIT_MAX from constants
    - Update `server/src/models/Question.js`: import ALLOWED_SUBJECTS, OPTION_KEYS, MAX_QUESTION_TEXT_LENGTH, MAX_OPTION_TEXT_LENGTH, MAX_EXPLANATION_LENGTH, MAX_CHALLENGE_REASONING_LENGTH from constants; remove local ALLOWED_SUBJECTS definition
    - Update `server/src/models/User.js`: import BCRYPT_SALT_ROUNDS, MAX_BIO_LENGTH from constants; replace hardcoded `10` in bcrypt.hash and `200` in maxlength
    - _Requirements: 10.9_

  - [x] 1.4 Update all frontend components to import from `client/src/config/constants.js`
    - Update `client/src/pages/QuestionFeedPage.jsx`: remove local ALLOWED_SUBJECTS and DIFFICULTY_COLORS, import from constants
    - Update `client/src/pages/QuestionDetailPage.jsx`: remove local OPTION_KEYS and DIFFICULTY_COLORS, import from constants
    - Update `client/src/pages/CreateQuestionPage.jsx`: remove local ALLOWED_SUBJECTS and OPTION_KEYS, import from constants
    - _Requirements: 11.6_


- [x] 2. Checkpoint — Constants extraction complete
  - Ensure all backend and frontend modules import from their respective constants files
  - Verify no hardcoded magic numbers remain in services, models, or components
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 3. Create repository layer
  - [x] 3.1 Create `server/src/repositories/userRepository.js`
    - Implement UserRepository class that accepts UserModel via constructor
    - Implement methods: findById(id, selectFields), findByEmail(email), create(data), updateById(id, updateFields), findLeaderboard(limit, selectFields, sortBy), incrementFields(id, incObj), atomicPointsUpdate(id, delta)
    - atomicPointsUpdate must perform atomic $inc then enforce floor-of-zero, matching current pointsEngine logic
    - _Requirements: 1.1, 1.4_

  - [ ]* 3.2 Write property tests for UserRepository
    - **Property 1: Repository classes expose all required methods** — verify UserRepository instance has all 7 specified methods as functions
    - **Validates: Requirements 1.1**
    - **Property 2: Repository methods delegate to the injected model** — verify calling UserRepository methods invokes corresponding mock model methods
    - **Validates: Requirements 1.4**

  - [x] 3.3 Create `server/src/repositories/questionRepository.js`
    - Implement QuestionRepository class that accepts QuestionModel via constructor
    - Implement methods: findById(id), findByIdWithPopulate(id, populates), create(data), deleteById(id), updateById(id, update, options), findWithFilters({ subject, difficulty, sortBy, page, limit }, userId), addChallenge(questionId, challengeData), findChallengeById(questionId, challengeId), updateChallenge(questionId, challengeId, update), findChallengedQuestions(threshold), save(doc)
    - findWithFilters must replicate the existing aggregation pipeline from questionService.getQuestions (unanswered-first, pagination, populate)
    - findChallengedQuestions must use aggregation to return non-hidden questions with challenges.length >= threshold, sorted by challengeCount desc
    - _Requirements: 2.1, 2.2, 2.4_

  - [ ]* 3.4 Write property tests for QuestionRepository
    - **Property 1: Repository classes expose all required methods** — verify QuestionRepository instance has all 11 specified methods as functions
    - **Validates: Requirements 2.1, 2.2**
    - **Property 2: Repository methods delegate to the injected model** — verify calling QuestionRepository methods invokes corresponding mock model methods
    - **Validates: Requirements 2.4**

  - [x] 3.5 Create `server/src/repositories/answerRepository.js`
    - Implement AnswerRepository class that accepts AnswerModel via constructor
    - Implement methods: create(data), findByUserAndQuestion(userId, questionId)
    - _Requirements: 3.1, 3.3_

  - [ ]* 3.6 Write property tests for AnswerRepository
    - **Property 1: Repository classes expose all required methods** — verify AnswerRepository instance has both specified methods as functions
    - **Validates: Requirements 3.1**
    - **Property 2: Repository methods delegate to the injected model** — verify calling AnswerRepository methods invokes corresponding mock model methods
    - **Validates: Requirements 3.3**

- [x] 4. Checkpoint — Repository layer complete
  - Ensure all three repository files exist with correct method signatures
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 5. Refactor services to use repositories
  - [x] 5.1 Refactor `server/src/utils/pointsEngine.js` to use UserRepository
    - Remove direct `require('../models/User')` import
    - Accept UserRepository instance (with default module-level instance pattern)
    - Replace User.updateOne and User.findOneAndUpdate with userRepository.atomicPointsUpdate
    - Import POINTS from constants instead of defining POINT_VALUES locally
    - _Requirements: 4.2, 4.3_

  - [x] 5.2 Refactor `server/src/services/authService.js` to use UserRepository
    - Remove direct `require('../models/User')` import
    - Create default UserRepository instance at module level
    - Replace User.findOne with userRepository.findByEmail
    - Replace User.create with userRepository.create
    - Replace User.findById with userRepository.findById
    - Accept optional repository injection via options parameter
    - _Requirements: 4.1, 4.3_

  - [x] 5.3 Refactor `server/src/services/userService.js` to use UserRepository
    - Remove direct `require('../models/User')` import
    - Create default UserRepository instance at module level
    - Replace User.findById with userRepository.findById
    - Replace User.findByIdAndUpdate with userRepository.updateById
    - Replace User.find().sort().limit() in getLeaderboard with userRepository.findLeaderboard
    - Replace direct user.save() calls in updateStreak with userRepository methods
    - Accept optional repository injection via options parameter
    - _Requirements: 4.1, 4.3_

  - [x] 5.4 Refactor `server/src/services/questionService.js` to use QuestionRepository
    - Remove direct `require('../models/Question')`, `require('../models/Answer')`, `require('../models/User')` imports
    - Create default QuestionRepository, AnswerRepository, UserRepository instances at module level
    - Replace Question.create with questionRepository.create
    - Replace Question.findById with questionRepository.findById / findByIdWithPopulate
    - Replace Question.findByIdAndDelete with questionRepository.deleteById
    - Replace the aggregation pipeline in getQuestions with questionRepository.findWithFilters
    - Replace User.findByIdAndUpdate with userRepository.incrementFields
    - Accept optional repository injection via options parameter
    - _Requirements: 4.1, 4.3_

  - [x] 5.5 Refactor `server/src/services/answerService.js` to use AnswerRepository and QuestionRepository
    - Remove direct `require('../models/Answer')`, `require('../models/Question')`, `require('../models/User')` imports
    - Create default AnswerRepository, QuestionRepository, UserRepository instances at module level
    - Replace Answer.create with answerRepository.create
    - Replace Question.findById with questionRepository.findById
    - Replace Question.findByIdAndUpdate with questionRepository.updateById
    - Replace User.findByIdAndUpdate with userRepository.incrementFields
    - Accept optional repository injection via options parameter
    - _Requirements: 4.1, 4.3_

  - [x] 5.6 Refactor `server/src/services/votingService.js` to use QuestionRepository
    - Remove direct `require('../models/Question')` import
    - Create default QuestionRepository instance at module level
    - Replace Question.findById with questionRepository.findById
    - Replace question.save() with questionRepository.save(question)
    - Import AUTO_HIDE_NET_DOWNVOTES from constants (if not already done in task 1.3)
    - Accept optional repository injection via options parameter
    - _Requirements: 4.1, 4.3_

  - [x] 5.7 Refactor `server/src/services/challengeService.js` to use QuestionRepository
    - Remove direct `require('../models/Question')` import
    - Create default QuestionRepository instance at module level
    - Replace Question.findById with questionRepository.findById
    - Replace question.challenges.push + question.save with questionRepository.addChallenge
    - Replace question.challenges.id() with questionRepository.findChallengeById
    - Replace question.save() with questionRepository.save(question)
    - Accept optional repository injection via options parameter
    - _Requirements: 4.1, 4.3_

  - [ ]* 5.8 Write property test for service equivalence
    - **Property 3: Refactored services produce identical results** — verify that refactored service functions using mock repositories produce the same outputs as the original logic for representative inputs
    - **Validates: Requirements 4.4**

- [x] 6. Checkpoint — Service refactoring complete
  - Ensure no service file directly imports a Mongoose model
  - Ensure all services use repository instances for data access
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 7. Update challenge model schema
  - [x] 7.1 Update `server/src/models/Question.js` challenge subdocument
    - Replace `agrees` array with `votes` array of ObjectId refs to User
    - Replace `agreeCount` with `voteCount` (Number, default 0)
    - Make `reasoning` optional (default `''`, remove `required: true`)
    - Import MAX_CHALLENGE_REASONING_LENGTH from constants for maxlength (if not already done)
    - _Requirements: 12.1_

- [ ] 8. Implement new backend endpoints and update challenge service
  - [x] 8.1 Add `getChallengedQuestions` to `server/src/services/questionService.js`
    - Implement getChallengedQuestions function that calls questionRepository.findChallengedQuestions(CHALLENGE_THRESHOLD)
    - Import CHALLENGE_THRESHOLD from constants
    - _Requirements: 7.1, 7.2, 7.4_

  - [x] 8.2 Add `getChallengedQuestions` controller in `server/src/controllers/questionController.js`
    - Add getChallengedQuestions handler that calls questionService.getChallengedQuestions and returns the result
    - Export the new handler
    - _Requirements: 7.1, 7.3_

  - [x] 8.3 Update `server/src/services/challengeService.js` — replace agreeChallenge with voteChallenge
    - Remove the agreeChallenge function
    - Add voteChallenge(questionId, challengeId, userId) function:
      - Find question and challenge via questionRepository
      - Check if any challenge on the question is already resolved → 400
      - Check if user already in challenge.votes → 409
      - Add userId to challenge.votes, increment challenge.voteCount
      - Group all challenges by sorted suggestedCorrectOptions, sum voteCount per group
      - If any group total >= RESOLUTION_THRESHOLD: update question.correctOptions, set questionType, mark matching challenges as resolved, award CHALLENGE_ACCEPTED points to first challenger
      - Save and return challenge
    - Import RESOLUTION_THRESHOLD, OPTION_KEYS from constants
    - _Requirements: 8.1, 8.2, 8.3, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_

  - [x] 8.4 Update `server/src/controllers/challengeController.js` — replace agreeChallenge with voteChallenge
    - Remove agreeChallenge handler
    - Add voteChallenge handler that calls challengeService.voteChallenge
    - Export the new handler
    - _Requirements: 8.1_

  - [x] 8.5 Update `server/src/routes/questions.js` — add new routes
    - Add `GET /challenged` route before `/:id` route (mapped to questionController.getChallengedQuestions)
    - Replace `POST /:id/challenge/:challengeId/agree` with `POST /:id/challenge/:challengeId/vote` (mapped to challengeController.voteChallenge)
    - _Requirements: 7.3, 8.1_

  - [ ]* 8.6 Write property tests for challenge voting and auto-resolution
    - **Property 6: Vote recording and duplicate prevention** — first vote succeeds, second vote returns 409
    - **Validates: Requirements 8.1, 8.2**
    - **Property 7: Auto-resolution triggers at vote threshold** — when group vote total reaches RESOLUTION_THRESHOLD, question correctOptions updates, matching challenges marked resolved, questionType recalculated, points awarded
    - **Validates: Requirements 9.1, 9.2, 9.3, 9.4**
    - **Property 8: Voting on resolved challenges returns 400** — any vote attempt on a question with a resolved challenge returns 400
    - **Validates: Requirements 9.6**
    - **Property 11: Question type derivation after resolution** — correctOptions.length === 1 → "single", > 1 → "multiple"
    - **Validates: Requirements 9.3**

  - [ ]* 8.7 Write property tests for challenged questions filtering
    - **Property 4: Challenged questions filtering by threshold** — findChallengedQuestions returns exactly non-hidden questions with challenges.length >= threshold
    - **Validates: Requirements 7.1, 12.2**

- [x] 9. Checkpoint — Backend endpoints complete
  - Ensure GET /api/questions/challenged returns correct data
  - Ensure POST /api/questions/:id/challenge/:challengeId/vote works with vote recording, duplicate prevention, and auto-resolution
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 10. Frontend challenge UX redesign
  - [x] 10.1 Update `client/src/components/Navbar.jsx` — add Challenged link
    - Add "Challenged" link between "Add Question" and "Leaderboard" pointing to /questions/challenged
    - _Requirements: 6.1_

  - [x] 10.2 Redesign challenge section in `client/src/pages/QuestionDetailPage.jsx`
    - Replace the existing challenge form (textarea + checkboxes) with an inline "Challenge" button
    - Default state: gray outline "Challenge" button
    - On click (if not already challenged): turn amber, show dropdown with A/B/C/D checkboxes for suggested correct options
    - On confirm: POST to `/questions/:id/challenge` with selected suggestedCorrectOptions (reasoning defaults to empty string)
    - On success: change button text to "Challenged" (amber, solid)
    - If already challenged: show "Already challenged" tooltip on click
    - Replace existing challenge list display: show challenges grouped by suggestedCorrectOptions with vote counts
    - Replace "Agree" button with vote functionality: clicking a suggestion group sends POST to `/questions/:id/challenge/:challengeId/vote`
    - Handle 409 (already voted) with inline "Already voted" message
    - Handle 400 (resolved) with "This challenge has been resolved" message
    - Remove local OPTION_KEYS and DIFFICULTY_COLORS if not already done; import from constants
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 6.5, 6.6_

  - [ ]* 10.3 Write property test for challenge suggestion grouping
    - **Property 5: Challenge suggestion grouping and vote aggregation** — grouping challenges by sorted suggestedCorrectOptions and summing voteCount produces correct totals per group
    - **Validates: Requirements 6.5, 8.3, 12.3**

- [ ] 11. Create ChallengedQuestionsPage and routing
  - [x] 11.1 Create `client/src/pages/ChallengedQuestionsPage.jsx`
    - Fetch data from GET /api/questions/challenged on mount
    - Display loading spinner while fetching
    - For each question: show questionText, options A–D, current correctOptions
    - Group challenges by sorted suggestedCorrectOptions combination
    - Display each group as a clickable card showing combination label (e.g., "A,C") and total vote count
    - On group click: POST /api/questions/:id/challenge/:challengeId/vote, update vote count optimistically
    - Handle errors: 409 (already voted), 400 (resolved), general errors
    - Import OPTION_KEYS, DIFFICULTY_COLORS from constants
    - _Requirements: 6.3, 6.4, 6.5, 6.6, 6.7, 7.2, 12.3_

  - [x] 11.2 Update `client/src/App.jsx` — add route for ChallengedQuestionsPage
    - Import ChallengedQuestionsPage
    - Add route `/questions/challenged` BEFORE `/questions/:id` to prevent param capture
    - Wrap in ProtectedRoute and AppLayout
    - _Requirements: 6.2_

  - [ ]* 11.3 Write property tests for ChallengedQuestionsPage rendering
    - **Property 9: Challenged questions response includes required fields** — verify response data structure contains questionText, options, correctOptions, and challenge entries with suggestedCorrectOptions, voteCount, user
    - **Validates: Requirements 7.2**
    - **Property 10: Challenged questions page renders all required information** — verify component renders question text, all four option values, and correct answer labels
    - **Validates: Requirements 6.4**

- [x] 12. Final checkpoint — All changes complete
  - Ensure all backend services use repositories, no direct Mongoose model imports in services
  - Ensure all magic numbers come from constants files
  - Ensure challenge model uses votes/voteCount instead of agrees/agreeCount
  - Ensure new endpoints work: GET /api/questions/challenged, POST /api/questions/:id/challenge/:challengeId/vote
  - Ensure frontend: inline challenge button, ChallengedQuestionsPage, Navbar link, constants imports
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation between major phases
- Property tests validate universal correctness properties from the design document
- The repository pattern uses default module-level instances with optional injection for testing
- The `/questions/challenged` route must be registered before `/questions/:id` in both backend and frontend routers
