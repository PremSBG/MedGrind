# Requirements Document

## Introduction

MedGrind is a full-stack community-driven medical MCQ (Multiple Choice Question) platform designed for medical school students. Inspired by LeetCode's approach to coding practice, MedGrind enables students to create, answer, vote on, and challenge medical questions across clinical and pre-clinical subjects. The platform features a gamification system with points, streaks, and leaderboards to encourage consistent study habits and community participation. The tech stack consists of a React 18+ frontend (Vite, Tailwind CSS, React Router v6), a Node.js/Express.js backend with Mongoose ODM, and a MongoDB database (Atlas free tier). The application is structured as a monorepo with separate `client/` and `server/` directories, targeting free-tier deployment on Vercel, Render.com, and MongoDB Atlas.

## Glossary

- **Platform**: The MedGrind web application as a whole, encompassing both the frontend client and the backend server.
- **Auth_Service**: The backend authentication module responsible for user registration, login, JWT token issuance, and token validation.
- **User_Service**: The backend module responsible for user profile management, leaderboard retrieval, and streak tracking.
- **Question_Service**: The backend module responsible for creating, retrieving, filtering, and managing MCQ questions.
- **Answer_Service**: The backend module responsible for recording and validating user answer submissions.
- **Voting_Service**: The backend module responsible for processing likes, downvotes, and approvals on questions, enforcing mutual exclusivity rules, and triggering auto-hide logic.
- **Challenge_Service**: The backend module responsible for managing answer challenges, tracking agreement votes, and auto-resolving challenges.
- **Points_Engine**: The backend utility module responsible for calculating and atomically updating user point totals based on defined actions.
- **Frontend_App**: The React single-page application that provides the user interface, routing, authentication context, and API service layer.
- **Question**: A medical MCQ entity containing question text, exactly 4 options (A/B/C/D), a subject, a difficulty level, an optional explanation, and associated metadata (votes, attempts, challenges).
- **Challenge**: A user-submitted dispute on a question's designated correct answer, including reasoning and suggested correct options, which can be agreed upon by other users.
- **Streak**: A count of consecutive calendar days a user has been active on the platform.
- **Net_Downvotes**: The value calculated as (downvoteCount - likeCount) for a given question.
- **Student**: An authenticated user of the platform who is a medical school student.

## Requirements

### Requirement 1: User Registration

**User Story:** As a prospective student, I want to register an account with my academic details, so that I can participate in the MedGrind community.

#### Acceptance Criteria

1. WHEN a registration request is received with valid name, email, password, college name, and current year, THE Auth_Service SHALL create a new user record and return a JWT token with the user's ID and email.
2. WHEN a registration request is received with an email that already exists in the database, THE Auth_Service SHALL return a 409 Conflict status with a descriptive error message.
3. WHEN a registration request is received with a password shorter than 6 characters, THE Auth_Service SHALL return a 400 Bad Request status with a validation error message.
4. WHEN a registration request is received with missing required fields (name, email, password, collegeName, currentYear), THE Auth_Service SHALL return a 400 Bad Request status indicating the missing fields.
5. THE Auth_Service SHALL hash the user password using bcrypt with 10 salt rounds before storing the user record.
6. WHEN a registration request is received with a currentYear value outside the range 1–6, THE Auth_Service SHALL return a 400 Bad Request status with a validation error message.

### Requirement 2: User Login

**User Story:** As a registered student, I want to log in with my email and password, so that I can access the platform.

#### Acceptance Criteria

1. WHEN a login request is received with a valid email and correct password, THE Auth_Service SHALL return a JWT token containing the user's ID and email, with a 7-day expiration.
2. WHEN a login request is received with an email that does not exist, THE Auth_Service SHALL return a 401 Unauthorized status with a generic "Invalid credentials" message.
3. WHEN a login request is received with an incorrect password, THE Auth_Service SHALL return a 401 Unauthorized status with a generic "Invalid credentials" message.
4. THE Auth_Service SHALL use the same error message for non-existent email and incorrect password to prevent user enumeration.

### Requirement 3: Authenticated Session Management

**User Story:** As a logged-in student, I want my session to persist across page reloads, so that I do not have to log in repeatedly.

#### Acceptance Criteria

1. THE Frontend_App SHALL store the JWT token in localStorage upon successful login or registration.
2. WHEN the Frontend_App loads, THE Frontend_App SHALL validate the stored JWT token by calling the GET /api/auth/me endpoint.
3. WHEN the GET /api/auth/me endpoint receives a request with a valid Bearer token, THE Auth_Service SHALL return the authenticated user's profile data (excluding the password).
4. WHEN the GET /api/auth/me endpoint receives a request with an invalid or expired token, THE Auth_Service SHALL return a 401 Unauthorized status.
5. WHEN a user triggers logout, THE Frontend_App SHALL remove the JWT token from localStorage and reset the authentication context state.
6. THE Auth_Service SHALL extract the JWT token from the Authorization header using the "Bearer" scheme.

### Requirement 4: Route Protection

**User Story:** As a platform operator, I want unauthenticated users to be redirected to the login page, so that protected content is only accessible to registered students.

#### Acceptance Criteria

1. WHEN an unauthenticated user navigates to a protected route, THE Frontend_App SHALL redirect the user to the login page.
2. WHEN an authenticated user navigates to a protected route, THE Frontend_App SHALL render the requested page component.
3. THE Frontend_App SHALL treat the following routes as protected: /questions, /questions/new, /questions/:id, /profile/:userId, /profile/edit, /leaderboard.

### Requirement 5: Question Creation

**User Story:** As a student, I want to create medical MCQs with options, subject tags, and difficulty levels, so that I can contribute to the question bank and earn points.

#### Acceptance Criteria

1. WHEN an authenticated user submits a valid question with question text, exactly 4 options (A/B/C/D), at least 1 correct option, a subject, and a difficulty level, THE Question_Service SHALL create the question record with the authenticated user as the author.
2. WHEN a question is created with exactly 1 correct option, THE Question_Service SHALL set the questionType to "single".
3. WHEN a question is created with more than 1 correct option, THE Question_Service SHALL set the questionType to "multiple".
4. WHEN a question creation request contains question text exceeding 1000 characters, THE Question_Service SHALL return a 400 Bad Request status with a validation error.
5. WHEN a question creation request contains an option text exceeding 300 characters, THE Question_Service SHALL return a 400 Bad Request status with a validation error.
6. WHEN a question creation request contains a subject not in the allowed subjects list, THE Question_Service SHALL return a 400 Bad Request status with a validation error.
7. WHEN a question creation request contains a difficulty not in ["Easy", "Medium", "Hard"], THE Question_Service SHALL return a 400 Bad Request status with a validation error.
8. WHEN a question is successfully created, THE Points_Engine SHALL increment the author's points by 2.
9. WHEN a question creation request does not contain exactly 4 options, THE Question_Service SHALL return a 400 Bad Request status with a validation error.

### Requirement 6: Question Feed and Filtering

**User Story:** As a student, I want to browse and filter questions by subject and difficulty, so that I can find relevant practice material.

#### Acceptance Criteria

1. WHEN a GET request is made to the questions endpoint without filters, THE Question_Service SHALL return a paginated list of questions sorted by creation date (newest first), excluding hidden questions.
2. WHEN a GET request includes a subject filter parameter, THE Question_Service SHALL return only questions matching the specified subject.
3. WHEN a GET request includes a difficulty filter parameter, THE Question_Service SHALL return only questions matching the specified difficulty.
4. WHEN a GET request includes page and limit parameters, THE Question_Service SHALL return the corresponding page of results with the specified number of questions per page.
5. WHEN a GET request includes a sortBy parameter, THE Question_Service SHALL sort results according to the specified sort criteria.
6. THE Question_Service SHALL include the total count of matching questions in the paginated response to enable frontend pagination controls.
7. WHEN a GET request is made to the questions endpoint by an authenticated user, THE Question_Service SHALL sort results so that questions the user has not yet answered appear before questions the user has already answered, within each sort criteria group.
8. WHEN a GET request includes filter parameters (subject, difficulty), THE Question_Service SHALL apply the unanswered-first sorting within the filtered result set, so that unanswered questions matching the filter appear before answered questions matching the same filter.

### Requirement 7: Question Detail Retrieval

**User Story:** As a student, I want to view a question's full details including options, votes, and challenges, so that I can answer and engage with the question.

#### Acceptance Criteria

1. WHEN a GET request is made for a specific question ID, THE Question_Service SHALL return the full question data including options, vote counts, challenge data, attempt statistics, and populated author information.
2. WHEN a GET request is made for a non-existent question ID, THE Question_Service SHALL return a 404 Not Found status.
3. THE Question_Service SHALL return hidden questions when accessed by direct URL (specific question ID), even though hidden questions are excluded from the feed.

### Requirement 8: Question Deletion

**User Story:** As a question author, I want to delete my own questions, so that I can remove content I no longer want published.

#### Acceptance Criteria

1. WHEN an authenticated user sends a delete request for a question the user authored, THE Question_Service SHALL delete the question record and return a 200 OK status.
2. WHEN an authenticated user sends a delete request for a question the user did not author, THE Question_Service SHALL return a 403 Forbidden status.
3. WHEN a delete request is made for a non-existent question, THE Question_Service SHALL return a 404 Not Found status.

### Requirement 9: Answer Submission

**User Story:** As a student, I want to submit my answer to a question and see if I got it right, so that I can test my medical knowledge.

#### Acceptance Criteria

1. WHEN an authenticated user submits selected options for a question, THE Answer_Service SHALL create an answer record, determine correctness by comparing selected options against the question's correct options, and return the result.
2. WHEN a user submits a correct answer, THE Points_Engine SHALL increment the user's points by 10.
3. WHEN a user submits an incorrect answer, THE Points_Engine SHALL not modify the user's points.
4. WHEN a user submits an answer, THE Question_Service SHALL increment the question's totalAttempts by 1.
5. WHEN a user submits a correct answer, THE Question_Service SHALL increment the question's correctAttempts by 1.
6. WHEN a user who has already answered a question submits another answer for the same question, THE Answer_Service SHALL return a 409 Conflict status indicating the question has already been answered.
7. THE Answer_Service SHALL enforce a compound unique index on (user, question) to guarantee one answer per user per question at the database level.
8. WHEN an answer is submitted, THE Answer_Service SHALL update the user's questionsAnswered count by 1, and if correct, update the correctAnswers count by 1.

### Requirement 10: Question Voting — Likes

**User Story:** As a student, I want to like high-quality questions, so that good content is promoted and the author is rewarded.

#### Acceptance Criteria

1. WHEN an authenticated user likes a question the user did not author, THE Voting_Service SHALL add the user's ID to the question's likes array and increment likeCount by 1.
2. WHEN an authenticated user likes a question the user already liked, THE Voting_Service SHALL remove the user's ID from the likes array and decrement likeCount by 1 (toggle off).
3. WHEN an authenticated user likes a question the user currently has downvoted, THE Voting_Service SHALL remove the downvote first, then apply the like (mutual exclusivity).
4. WHEN a user attempts to like a question the user authored, THE Voting_Service SHALL return a 403 Forbidden status.
5. WHEN a like is added to a question, THE Points_Engine SHALL increment the question author's points by 3.
6. WHEN a like is removed from a question (toggled off), THE Points_Engine SHALL decrement the question author's points by 3.

### Requirement 11: Question Voting — Downvotes

**User Story:** As a student, I want to downvote low-quality or incorrect questions, so that poor content is deprioritized.

#### Acceptance Criteria

1. WHEN an authenticated user downvotes a question the user did not author, THE Voting_Service SHALL add the user's ID to the question's downvotes array and increment downvoteCount by 1.
2. WHEN an authenticated user downvotes a question the user already downvoted, THE Voting_Service SHALL remove the user's ID from the downvotes array and decrement downvoteCount by 1 (toggle off).
3. WHEN an authenticated user downvotes a question the user currently has liked, THE Voting_Service SHALL remove the like first, then apply the downvote (mutual exclusivity).
4. WHEN a user attempts to downvote a question the user authored, THE Voting_Service SHALL return a 403 Forbidden status.
5. WHEN a downvote is added to a question, THE Points_Engine SHALL decrement the question author's points by 3.
6. WHEN a downvote is removed from a question (toggled off), THE Points_Engine SHALL increment the question author's points by 3.
7. WHEN a downvote causes the question's Net_Downvotes to reach 5 or more and the question is not already hidden, THE Voting_Service SHALL set the question's isHidden flag to true and THE Points_Engine SHALL decrement the question author's points by 10.

### Requirement 12: Question Voting — Approvals

**User Story:** As a student, I want to approve questions I find clinically accurate, so that verified content is highlighted.

#### Acceptance Criteria

1. WHEN an authenticated user approves a question the user did not author, THE Voting_Service SHALL add the user's ID to the question's approvals array and increment approvalCount by 1.
2. WHEN an authenticated user approves a question the user already approved, THE Voting_Service SHALL remove the user's ID from the approvals array and decrement approvalCount by 1 (toggle off).
3. WHEN a user attempts to approve a question the user authored, THE Voting_Service SHALL return a 403 Forbidden status.
4. WHEN an approval is added to a question, THE Points_Engine SHALL increment the question author's points by 5.
5. WHEN an approval is removed from a question (toggled off), THE Points_Engine SHALL decrement the question author's points by 5.
6. THE Voting_Service SHALL allow a user to both like and approve the same question (approvals are independent of likes/downvotes).

### Requirement 13: Answer Challenges

**User Story:** As a student, I want to challenge a question's designated correct answer if I believe it is wrong, so that incorrect content can be corrected by the community.

#### Acceptance Criteria

1. WHEN an authenticated user submits a challenge with reasoning (max 500 chars) and suggested correct options for a question, THE Challenge_Service SHALL add the challenge to the question's challenges array.
2. WHEN a challenge reasoning exceeds 500 characters, THE Challenge_Service SHALL return a 400 Bad Request status with a validation error.
3. WHEN an authenticated user agrees with an existing unresolved challenge, THE Challenge_Service SHALL add the user's ID to the challenge's agrees array and increment agreeCount by 1.
4. WHEN a challenge's agreeCount reaches 3, THE Challenge_Service SHALL mark the challenge as resolved, update the question's correct options to match the challenge's suggestedCorrectOptions, and recalculate the questionType.
5. WHEN a challenge is resolved (3 agrees), THE Points_Engine SHALL increment the challenging user's points by 7.
6. WHEN a user attempts to agree with a challenge the user already agreed with, THE Challenge_Service SHALL return a 409 Conflict status.

### Requirement 14: Points System

**User Story:** As a student, I want to earn points for contributing and answering correctly, so that I am motivated to participate actively.

#### Acceptance Criteria

1. THE Points_Engine SHALL update user points atomically using MongoDB $inc operations to prevent race conditions.
2. THE Points_Engine SHALL enforce a minimum point value of 0; if a point deduction would result in a negative total, THE Points_Engine SHALL set the user's points to 0.
3. THE Points_Engine SHALL apply the following point values: correct answer +10, add question +2, question liked +3, like removed -3, question approved +5, approval removed -5, question downvoted -3, downvote removed +3, question auto-hidden -10, challenge accepted +7, daily streak +1.

### Requirement 15: Daily Login Streak

**User Story:** As a student, I want to maintain a daily login streak, so that I am rewarded for consistent study habits.

#### Acceptance Criteria

1. WHEN a user makes an authenticated request and the user's lastActiveDate is the previous calendar day, THE User_Service SHALL increment the user's streak by 1, update lastActiveDate to the current date, and THE Points_Engine SHALL increment the user's points by 1.
2. WHEN a user makes an authenticated request and the user's lastActiveDate is the current calendar day, THE User_Service SHALL not modify the streak or award streak points.
3. WHEN a user makes an authenticated request and the user's lastActiveDate is more than 1 calendar day ago, THE User_Service SHALL reset the user's streak to 1 and update lastActiveDate to the current date.
4. WHEN a user has no lastActiveDate (first activity), THE User_Service SHALL set the streak to 1 and set lastActiveDate to the current date.

### Requirement 16: User Profile

**User Story:** As a student, I want to view and edit my profile, so that I can track my progress and update my information.

#### Acceptance Criteria

1. WHEN a GET request is made for a user profile by user ID, THE User_Service SHALL return the user's public profile data (name, collegeName, currentYear, bio, points, questionsAdded, questionsAnswered, correctAnswers, streak, createdAt) excluding the password.
2. WHEN an authenticated user submits a profile update with valid fields (name, collegeName, currentYear, bio), THE User_Service SHALL update the user record and return the updated profile.
3. WHEN a profile update includes a bio exceeding 200 characters, THE User_Service SHALL return a 400 Bad Request status with a validation error.
4. WHEN a GET request is made for a non-existent user ID, THE User_Service SHALL return a 404 Not Found status.

### Requirement 17: Leaderboard

**User Story:** As a student, I want to see a leaderboard of top-performing students, so that I can compare my progress with peers.

#### Acceptance Criteria

1. WHEN a GET request is made to the leaderboard endpoint, THE User_Service SHALL return a list of users sorted by points in descending order.
2. THE User_Service SHALL return each leaderboard entry with the user's name, collegeName, points, correctAnswers, and questionsAdded.
3. THE User_Service SHALL limit the leaderboard response to a reasonable page size to maintain performance.

### Requirement 18: Rate Limiting

**User Story:** As a platform operator, I want to rate-limit authentication endpoints, so that the platform is protected against brute-force attacks.

#### Acceptance Criteria

1. THE Auth_Service SHALL enforce a rate limit of 20 requests per 15-minute window on the registration and login endpoints.
2. WHEN a client exceeds the rate limit, THE Auth_Service SHALL return a 429 Too Many Requests status.

### Requirement 19: Frontend Routing and Pages

**User Story:** As a student, I want to navigate between pages seamlessly, so that I can access all platform features through a single-page application.

#### Acceptance Criteria

1. THE Frontend_App SHALL provide the following routes: / (login), /register, /questions (feed), /questions/new (create), /questions/:id (detail), /profile/:userId, /profile/edit, /leaderboard.
2. THE Frontend_App SHALL render a persistent navigation bar on all authenticated pages with links to the question feed, create question, leaderboard, and user profile.
3. THE Frontend_App SHALL display a loading spinner during asynchronous data fetching operations.

### Requirement 20: Frontend Authentication Context

**User Story:** As a developer, I want a centralized authentication state, so that all components can access the current user's authentication status consistently.

#### Acceptance Criteria

1. THE Frontend_App SHALL provide a React Context that exposes user data, token, and isAuthenticated state to all child components.
2. THE Frontend_App SHALL provide login, register, logout, and updateProfile functions through the authentication context.
3. WHEN the authentication context's login or register function is called successfully, THE Frontend_App SHALL store the token in localStorage and update the context state.

### Requirement 21: Backend Configuration and Error Handling

**User Story:** As a developer, I want centralized configuration and consistent error handling, so that the backend is maintainable and produces predictable error responses.

#### Acceptance Criteria

1. THE Platform SHALL load configuration from environment variables: PORT, MONGODB_URI, JWT_SECRET, CORS_ORIGIN, NODE_ENV.
2. THE Platform SHALL enable CORS with a configurable origin derived from the CORS_ORIGIN environment variable.
3. THE Platform SHALL limit JSON request body size to 10 kilobytes.
4. WHEN an unhandled error occurs in any route handler, THE Platform SHALL return a consistent JSON error response with an appropriate HTTP status code and error message.
5. WHILE the NODE_ENV is set to "development", THE Platform SHALL include the error stack trace in error responses.

### Requirement 22: Database Design and Indexing

**User Story:** As a developer, I want optimized database schemas with proper indexing, so that queries perform well within MongoDB Atlas free-tier constraints.

#### Acceptance Criteria

1. THE Platform SHALL define a compound unique index on the Answer collection for the (user, question) field pair.
2. THE Platform SHALL define an index on the Question collection for the subject and difficulty fields to support filtered queries.
3. THE Platform SHALL define a unique index on the User collection for the email field.
4. THE Platform SHALL use Mongoose timestamps option to auto-manage createdAt and updatedAt fields on all collections.

### Requirement 23: Deployment Documentation

**User Story:** As a developer, I want clear deployment instructions, so that I can deploy the platform to free-tier hosting services.

#### Acceptance Criteria

1. THE Platform SHALL include a DEPLOYMENT.md file with step-by-step instructions for deploying the frontend to Vercel, the backend to Render.com, and the database to MongoDB Atlas free tier.
2. THE Platform SHALL include a README.md file with a project overview, feature list, tech stack description, and local development setup instructions.
3. THE Platform SHALL include .env.example files in both client/ and server/ directories listing all required environment variables with placeholder values.
