const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const questionController = require('../controllers/questionController');
const answerController = require('../controllers/answerController');
const votingController = require('../controllers/votingController');
const challengeController = require('../controllers/challengeController');
const commentController = require('../controllers/commentController');

// All question routes require auth
router.use(auth);

router.get('/', questionController.getQuestions);
router.post('/', questionController.createQuestion);
router.get('/challenged', questionController.getChallengedQuestions);
router.get('/:id', questionController.getQuestion);
router.delete('/:id', questionController.deleteQuestion);

// Answers
router.post('/:id/answer', answerController.submitAnswer);

// Voting
router.post('/:id/like', votingController.toggleLike);
router.post('/:id/downvote', votingController.toggleDownvote);
router.post('/:id/approve', votingController.toggleApproval);

// Challenges
router.post('/:id/challenge', challengeController.createChallenge);
router.post('/:id/challenge/:challengeId/agree', challengeController.agreeChallenge);

// Comments / Discussion
router.get('/:id/comments', commentController.getComments);
router.post('/:id/comments', commentController.addComment);
router.delete('/:id/comments/:commentId', commentController.deleteComment);

module.exports = router;
