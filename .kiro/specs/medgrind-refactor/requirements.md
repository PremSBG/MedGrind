# Requirements Document

## Introduction

This document specifies three interconnected enhancements to the existing MedGrind platform: (1) introducing a Repository/DAO layer between services and Mongoose models to decouple data access from business logic, (2) redesigning the challenge user experience with an inline challenge button, a dedicated challenged-questions view with grouped vote suggestions, and configurable auto-resolution, and (3) extracting all magic numbers and configurable values into centralized constants files on both backend and frontend. These changes improve testability, maintainability, and code quality across the entire codebase.

## Glossary

- **Repository**: A class that encapsulates all database operations for a specific model, exposing methods such as findById, create, update, and delete. Services call Repository methods instead of Mongoose model methods directly.
- **User_Repository**: The Repository for the User model, handling all User document CRUD and atomic point updates.
- **Question_Repository**: The Repository for the Question model, handling all Question document CRUD, aggregation queries, and embedded challenge subdocument operations.
- **Answer_Repository**: The Repository for the Answer model, handling Answer document creation and lookup.
- **Challenge_Suggestion**: A unique combination of suggested correct options submitted by one or more challengers for a given question. Multiple users may submit or vote on the same suggestion.
- **Challenge_Vote**: A user's vote in support of a specific Challenge_Suggestion on a question.
- **Challenge_Threshold**: The configurable minimum number of total challenges a question must have before it appears in the Challenged Questions view.
- **Resolution_Threshold**: The configurable minimum number of votes a single Challenge_Suggestion must accumulate before the challenge is auto-resolved and the question's correct options are updated.
- **Backend_Constants**: The centralized configuration file at `server/src/config/constants.js` containing all backend magic numbers and configurable values.
- **Frontend_Constants**: The centralized configuration file at `client/src/config/constants.js` containing all frontend magic numbers and configurable values.
- **Question_Detail_Page**: The frontend page component that displays a single question's full details, options, voting controls, answer submission, and challenge interactions.
- **Challenged_Questions_Page**: A new frontend page that displays all questions whose total challenge count meets or exceeds the Challenge_Threshold, with grouped suggestion voting.
- **Points_Engine**: The backend utility module responsible for calculating and atomically updating user point totals based on defined actions (existing module, to be refactored to use User_Repository).
- **Challenge_Service**: The backend module responsible for managing answer challenges, tracking votes per suggestion, and auto-resolving challenges.
- **Voting_Service**: The backend module responsible for processing likes, downvotes, and approvals on questions.
- **Frontend_App**: The React single-page application that provides the user interface.

## Requirements

### Requirement 1: Repository Layer — User Repository

**User Story:** As a developer, I want all User database operations encapsulated in a User_Repository, so that services are decoupled from Mongoose and can be tested with mock repositories.

#### Acceptance Criteria

1. THE User_Repository SHALL expose methods for findById, findByEmail, create, updateById, findLeaderboard, incrementFields, and atomicPointsUpdate operations on the User model.
2. WHEN a service needs to read or write User data, THE service SHALL call User_Repository methods instead of calling Mongoose model methods directly.
3. THE Points_Engine SHALL call User_Repository.atomicPointsUpdate to perform atomic $inc and floor-of-zero enforcement instead of calling User.updateOne and User.findOneAndUpdate directly.
4. THE User_Repository SHALL accept the Mongoose User model as a dependency, enabling substitution with an in-memory implementation for testing.

### Requirement 2: Repository Layer — Question Repository

**User Story:** As a developer, I want all Question database operations encapsulated in a Question_Repository, so that question-related services are decoupled from Mongoose.

#### Acceptance Criteria

1. THE Question_Repository SHALL expose methods for findById, create, deleteById, updateById, findWithFilters (supporting subject, difficulty, pagination, sorting, and unanswered-first logic), findByIdWithPopulate, and aggregation operations on the Question model.
2. THE Question_Repository SHALL expose methods for challenge subdocument operations: addChallenge, findChallengeById, updateChallenge, and findChallengedQuestions (questions with total challenge count meeting a given threshold).
3. WHEN a service needs to read or write Question data, THE service SHALL call Question_Repository methods instead of calling Mongoose model methods directly.
4. THE Question_Repository SHALL accept the Mongoose Question model as a dependency, enabling substitution with an in-memory implementation for testing.

### Requirement 3: Repository Layer — Answer Repository

**User Story:** As a developer, I want all Answer database operations encapsulated in an Answer_Repository, so that the answer service is decoupled from Mongoose.

#### Acceptance Criteria

1. THE Answer_Repository SHALL expose methods for create and findByUserAndQuestion operations on the Answer model.
2. WHEN the Answer_Service needs to create or query Answer data, THE Answer_Service SHALL call Answer_Repository methods instead of calling Mongoose model methods directly.
3. THE Answer_Repository SHALL accept the Mongoose Answer model as a dependency, enabling substitution with an in-memory implementation for testing.

### Requirement 4: Service Layer Refactoring

**User Story:** As a developer, I want all existing services refactored to use repositories, so that no service directly imports or calls Mongoose models.

#### Acceptance Criteria

1. WHEN the refactoring is complete, THE authService, userService, questionService, answerService, votingService, and challengeService SHALL import and use their respective Repository instances instead of importing Mongoose models directly.
2. THE Points_Engine SHALL import and use User_Repository instead of importing the User model directly.
3. WHEN a service currently uses Question.findById, User.findByIdAndUpdate, Answer.create, or any other direct Mongoose call, THE service SHALL replace that call with the equivalent Repository method.
4. THE refactored services SHALL produce identical API responses and side effects as the current implementation for all existing endpoints.

### Requirement 5: Challenge UX — Inline Challenge Button

**User Story:** As a student, I want a streamlined challenge button on the question detail page, so that I can quickly challenge a question's answer without a separate form.

#### Acceptance Criteria

1. THE Question_Detail_Page SHALL display a "Challenge" button in the question detail view.
2. WHEN a user clicks the "Challenge" button for the first time on a question the user has not yet challenged, THE Question_Detail_Page SHALL change the button color to amber/orange and display an inline dropdown with checkboxes for options A, B, C, and D to select the suggested correct answer(s).
3. WHEN a user selects at least one option and confirms the challenge, THE Frontend_App SHALL send a POST request to the challenge endpoint with the selected suggested correct options.
4. WHEN the challenge is successfully submitted, THE Question_Detail_Page SHALL change the button text to "Challenged" and keep the amber/orange color.
5. WHEN a user who has already challenged a question clicks the "Challenged" button again, THE Question_Detail_Page SHALL display a tooltip or inline message stating "Already challenged".
6. WHEN a challenge submission fails, THE Question_Detail_Page SHALL display the error message returned by the server.

### Requirement 6: Challenge UX — Challenged Questions View

**User Story:** As a student, I want to see all heavily-challenged questions in a dedicated view, so that I can help the community resolve disputed answers.

#### Acceptance Criteria

1. THE Frontend_App SHALL add a "Challenged" navigation link in the Navbar component.
2. THE Frontend_App SHALL provide a route at /questions/challenged that renders the Challenged_Questions_Page.
3. WHEN the Challenged_Questions_Page loads, THE Frontend_App SHALL fetch questions from GET /api/questions/challenged.
4. THE Challenged_Questions_Page SHALL display each challenged question with: the question text, the four options (A, B, C, D), and the current official correct answer(s).
5. THE Challenged_Questions_Page SHALL display below each question a box showing all unique Challenge_Suggestions grouped by suggested answer combination, with each group showing the combination label (e.g., "A,C") and its vote count.
6. WHEN a user clicks on a Challenge_Suggestion group, THE Frontend_App SHALL send a vote request to the backend for that suggestion, and THE Challenged_Questions_Page SHALL update the displayed vote count.
7. THE Challenged_Questions_Page SHALL display a loading spinner while data is being fetched.

### Requirement 7: Challenge Backend — Challenged Questions Endpoint

**User Story:** As a developer, I want a dedicated endpoint to retrieve questions with high challenge counts, so that the frontend can display the challenged questions view.

#### Acceptance Criteria

1. WHEN a GET request is made to /api/questions/challenged, THE Question_Service SHALL return all questions where the total number of challenges is greater than or equal to the Challenge_Threshold value defined in Backend_Constants.
2. THE response SHALL include for each question: the question data, the current correct options, and all challenge entries with their suggested correct options and vote counts.
3. THE endpoint SHALL require authentication (valid Bearer token).
4. THE Challenge_Threshold value SHALL default to 5 and be configurable via Backend_Constants.

### Requirement 8: Challenge Backend — Suggestion Voting

**User Story:** As a student, I want to vote on challenge suggestions I agree with, so that the community can collectively correct wrong answers.

#### Acceptance Criteria

1. WHEN an authenticated user votes on a Challenge_Suggestion for a question, THE Challenge_Service SHALL record the user's vote for that specific suggestion combination.
2. WHEN a user attempts to vote on a Challenge_Suggestion the user has already voted on, THE Challenge_Service SHALL return a 409 Conflict status.
3. THE Challenge_Service SHALL track votes per unique suggested-answer combination across all challenges on a question, grouping challenges with identical suggestedCorrectOptions together for vote counting.

### Requirement 9: Challenge Backend — Auto-Resolution

**User Story:** As a platform operator, I want challenges to auto-resolve when enough users agree on a correction, so that wrong answers are fixed without manual intervention.

#### Acceptance Criteria

1. WHEN a Challenge_Suggestion's total vote count reaches the Resolution_Threshold defined in Backend_Constants, THE Challenge_Service SHALL update the question's correctOptions to match the winning suggestion.
2. WHEN a challenge is auto-resolved, THE Challenge_Service SHALL mark all challenges with the winning suggestedCorrectOptions as resolved.
3. WHEN a challenge is auto-resolved, THE Challenge_Service SHALL recalculate the question's questionType based on the new correctOptions length (1 = "single", more than 1 = "multiple").
4. WHEN a challenge is auto-resolved, THE Points_Engine SHALL award points to the user who first submitted the winning Challenge_Suggestion.
5. THE Resolution_Threshold value SHALL default to 10 and be configurable via Backend_Constants.
6. IF a challenge has already been resolved for a question, THEN THE Challenge_Service SHALL return a 400 Bad Request status when a user attempts to vote on suggestions for that question.

### Requirement 10: Backend Constants File

**User Story:** As a developer, I want all magic numbers and configurable values centralized in a constants file, so that the codebase is maintainable and values are easy to adjust.

#### Acceptance Criteria

1. THE Backend_Constants file at `server/src/config/constants.js` SHALL define point values for all Points_Engine actions: CORRECT_ANSWER (10), ADD_QUESTION (2), QUESTION_LIKED (3), LIKE_REMOVED (-3), QUESTION_APPROVED (5), APPROVAL_REMOVED (-5), QUESTION_DOWNVOTED (-3), DOWNVOTE_REMOVED (3), QUESTION_AUTO_HIDDEN (-10), CHALLENGE_ACCEPTED (7), DAILY_STREAK (1).
2. THE Backend_Constants file SHALL define threshold values: AUTO_HIDE_NET_DOWNVOTES (5), CHALLENGE_THRESHOLD (5), RESOLUTION_THRESHOLD (10).
3. THE Backend_Constants file SHALL define pagination defaults: DEFAULT_PAGE_SIZE (10), MAX_PAGE_SIZE (50), LEADERBOARD_DEFAULT_LIMIT (50), LEADERBOARD_MAX_LIMIT (100).
4. THE Backend_Constants file SHALL define rate limiting values: AUTH_RATE_LIMIT_WINDOW_MS (900000), AUTH_RATE_LIMIT_MAX (20).
5. THE Backend_Constants file SHALL define security values: BCRYPT_SALT_ROUNDS (10), JWT_EXPIRY ('7d').
6. THE Backend_Constants file SHALL define field length limits: MAX_QUESTION_TEXT_LENGTH (1000), MAX_OPTION_TEXT_LENGTH (300), MAX_EXPLANATION_LENGTH (500), MAX_CHALLENGE_REASONING_LENGTH (500), MAX_BIO_LENGTH (200).
7. THE Backend_Constants file SHALL define the ALLOWED_SUBJECTS array and DIFFICULTY_LEVELS array.
8. THE Backend_Constants file SHALL define OPTION_KEYS as ['A', 'B', 'C', 'D'].
9. WHEN any backend module references a magic number or configurable value, THE module SHALL import the value from Backend_Constants instead of using a hardcoded literal.

### Requirement 11: Frontend Constants File

**User Story:** As a developer, I want all frontend magic numbers and configurable values centralized in a constants file, so that the frontend codebase is consistent and maintainable.

#### Acceptance Criteria

1. THE Frontend_Constants file at `client/src/config/constants.js` SHALL define pagination defaults: DEFAULT_PAGE_SIZE (10).
2. THE Frontend_Constants file SHALL define the ALLOWED_SUBJECTS array matching the backend list.
3. THE Frontend_Constants file SHALL define DIFFICULTY_LEVELS as ['Easy', 'Medium', 'Hard'].
4. THE Frontend_Constants file SHALL define OPTION_KEYS as ['A', 'B', 'C', 'D'].
5. THE Frontend_Constants file SHALL define DIFFICULTY_COLORS mapping each difficulty level to its Tailwind CSS classes.
6. WHEN any frontend component references a magic number, subject list, difficulty list, or option keys, THE component SHALL import the value from Frontend_Constants instead of defining it locally.

### Requirement 12: Challenge Model Update

**User Story:** As a developer, I want the challenge data model updated to support per-suggestion vote tracking, so that the new challenge UX can display grouped suggestions with vote counts.

#### Acceptance Criteria

1. THE Question model's challenge subdocument SHALL include a votes array of user ObjectIds and a voteCount field to track votes per individual challenge entry.
2. THE Question_Repository.findChallengedQuestions method SHALL return questions where the total number of challenge entries meets or exceeds the Challenge_Threshold.
3. WHEN the Challenged_Questions_Page groups challenges by suggestedCorrectOptions combination, THE Frontend_App SHALL sum the voteCount values of all challenges sharing the same combination to display the total votes per suggestion group.
