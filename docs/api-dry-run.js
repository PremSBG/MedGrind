/**
 * MedGrind v2 — API Dry Run Test Script
 *
 * Tests all major API endpoints end-to-end against a running server.
 * Requires: node >= 18 (uses native fetch)
 *
 * Usage:
 *   # Start server first (make server-watch or make dev)
 *   node docs/api-dry-run.js
 *
 * Note: Firebase token verification is bypassed in this script.
 * You need to either:
 *   a) Set FIREBASE_PROJECT_ID in .env.dev (real Firebase tokens)
 *   b) Or temporarily mock auth middleware for dry-run testing
 */

const BASE = process.env.API_URL || 'http://localhost:5000/api';
const FIREBASE_TOKEN = process.env.FIREBASE_TEST_TOKEN || 'test-token';

let passed = 0;
let failed = 0;
let createdQuestionId = '';
let createdCommentId = '';

const h = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${FIREBASE_TOKEN}` };

async function req(method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: h,
    body: body ? JSON.stringify(body) : undefined,
  });
  let data;
  try { data = await res.json(); } catch { data = {}; }
  return { status: res.status, data };
}

function test(name, condition, info = '') {
  if (condition) {
    console.log(`  ✓ ${name}`);
    passed++;
  } else {
    console.log(`  ✗ ${name}${info ? ' — ' + info : ''}`);
    failed++;
  }
}

async function run() {
  console.log(`\nMedGrind v2 API Dry Run → ${BASE}\n`);

  // ── Health ──────────────────────────────────────────────────
  console.log('[ Health ]');
  const health = await fetch(`${BASE.replace('/api', '')}/health`).then(r => r.json()).catch(() => ({}));
  test('GET /health returns ok', health.status === 'ok', JSON.stringify(health));

  // ── Auth ────────────────────────────────────────────────────
  console.log('\n[ Auth ]');

  const checkProfile = await req('POST', '/auth/check-profile', { firebaseUid: 'dry-run-uid' });
  test('POST /auth/check-profile responds', [200, 404].includes(checkProfile.status));

  const register = await req('POST', '/auth/register', {
    firebaseUid: 'dry-run-uid-' + Date.now(),
    name: 'Dry Run User',
    email: `dryrun${Date.now()}@test.com`,
    collegeName: 'Test Medical College',
    currentYear: 2,
  });
  test('POST /auth/register returns 201 or 200', [200, 201].includes(register.status));

  const me = await req('GET', '/auth/me');
  test('GET /auth/me responds', [200, 401].includes(me.status));

  // ── Questions ───────────────────────────────────────────────
  console.log('\n[ Questions ]');

  const feed = await req('GET', '/questions?page=1&limit=5');
  test('GET /questions returns array', feed.status === 200 && Array.isArray(feed.data.questions),
    `status=${feed.status}`);
  test('GET /questions has total field', typeof feed.data.total === 'number');

  const feedFiltered = await req('GET', '/questions?subject=Anatomy&difficulty=Easy');
  test('GET /questions with filters responds 200', feedFiltered.status === 200);

  const createQ = await req('POST', '/questions', {
    questionText: 'Dry run: Which nerve causes wrist drop?',
    options: { A: 'Ulnar', B: 'Radial', C: 'Median', D: 'Musculocutaneous' },
    correctOptions: ['B'],
    subject: 'Anatomy',
    difficulty: 'Easy',
    explanation: 'The radial nerve innervates the extensor compartment of the forearm.',
  });
  test('POST /questions creates question', [200, 201].includes(createQ.status), `status=${createQ.status}`);
  if (createQ.data.question?._id) createdQuestionId = createQ.data.question._id;

  if (createdQuestionId) {
    const getQ = await req('GET', `/questions/${createdQuestionId}`);
    test('GET /questions/:id returns question', getQ.status === 200 && getQ.data.question?.questionText);

    // Answer
    const answer = await req('POST', `/questions/${createdQuestionId}/answer`, { selectedOptions: ['B'] });
    test('POST /questions/:id/answer responds', [200, 201, 409].includes(answer.status));
    if (answer.status === 200 || answer.status === 201) {
      test('Answer has isCorrect field', typeof answer.data.isCorrect === 'boolean');
    }

    // Voting (may 403 if same user as author)
    const like = await req('POST', `/questions/${createdQuestionId}/like`);
    test('POST /questions/:id/like responds', [200, 403].includes(like.status));

    const downvote = await req('POST', `/questions/${createdQuestionId}/downvote`);
    test('POST /questions/:id/downvote responds', [200, 403].includes(downvote.status));

    const approve = await req('POST', `/questions/${createdQuestionId}/approve`);
    test('POST /questions/:id/approve responds', [200, 403].includes(approve.status));

    // Challenge
    const challenge = await req('POST', `/questions/${createdQuestionId}/challenge`, {
      reasoning: 'Dry run challenge reasoning for testing',
      suggestedCorrectOptions: ['A'],
    });
    test('POST /questions/:id/challenge responds', [200, 201, 400].includes(challenge.status));
  }

  // ── Comments ────────────────────────────────────────────────
  console.log('\n[ Comments ]');

  if (createdQuestionId) {
    const getComments = await req('GET', `/questions/${createdQuestionId}/comments`);
    test('GET /questions/:id/comments returns array', getComments.status === 200 && Array.isArray(getComments.data.comments));

    const postComment = await req('POST', `/questions/${createdQuestionId}/comments`, {
      text: 'Dry run test comment — please ignore',
    });
    test('POST /questions/:id/comments creates comment', [200, 201].includes(postComment.status));
    if (postComment.data.comment?._id) createdCommentId = postComment.data.comment._id;

    if (createdCommentId) {
      const delComment = await req('DELETE', `/questions/${createdQuestionId}/comments/${createdCommentId}`);
      test('DELETE /questions/:id/comments/:id deletes comment', delComment.status === 200);
    }
  }

  // ── Users ────────────────────────────────────────────────────
  console.log('\n[ Users ]');

  const leaderboard = await req('GET', '/users/leaderboard');
  test('GET /users/leaderboard returns array', leaderboard.status === 200 && Array.isArray(leaderboard.data.users));

  const updateProfile = await req('PUT', '/users/profile', { bio: 'Dry run bio update' });
  test('PUT /users/profile responds', [200, 404].includes(updateProfile.status));

  // ── Scores ───────────────────────────────────────────────────
  console.log('\n[ Scores ]');

  const scores = await req('GET', '/scores');
  test('GET /scores returns config', scores.status === 200 && scores.data.config?.points);

  // ── Admin ────────────────────────────────────────────────────
  console.log('\n[ Admin (requires admin role) ]');

  const adminUsers = await req('GET', '/admin/users');
  test('GET /admin/users responds', [200, 403].includes(adminUsers.status),
    adminUsers.status === 403 ? 'expected if not admin' : '');

  const adminQuestions = await req('GET', '/admin/questions');
  test('GET /admin/questions responds', [200, 403].includes(adminQuestions.status));

  const adminScoreConfig = await req('GET', '/admin/score-config');
  test('GET /admin/score-config responds', [200, 403].includes(adminScoreConfig.status));

  // ── Cleanup ───────────────────────────────────────────────────
  if (createdQuestionId) {
    const del = await req('DELETE', `/questions/${createdQuestionId}`);
    test('DELETE test question (cleanup)', [200, 403].includes(del.status));
  }

  // ── Summary ───────────────────────────────────────────────────
  console.log(`\n${'─'.repeat(40)}`);
  console.log(`  Results: ${passed} passed, ${failed} failed`);
  if (failed === 0) {
    console.log('  All checks passed ✓\n');
  } else {
    console.log(`  ${failed} check(s) need attention\n`);
    process.exit(1);
  }
}

run().catch(err => {
  console.error('\nDry run error:', err.message);
  console.error('Is the server running? Try: make server-watch\n');
  process.exit(1);
});
