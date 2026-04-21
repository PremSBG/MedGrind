const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { adminOnly } = require('../middleware/auth');
const adminController = require('../controllers/adminController');

// All admin routes require auth + admin role
router.use(auth, adminOnly);

// Users
router.get('/users', adminController.getUsers);
router.post('/users/:userId/block', adminController.blockUser);
router.post('/users/:userId/unblock', adminController.unblockUser);
router.put('/users/:userId/role', adminController.setRole);

// Questions
router.get('/questions', adminController.getQuestions);
router.put('/questions/:questionId', adminController.editQuestion);
router.delete('/questions/:questionId', adminController.deleteQuestion);
router.post('/questions/:questionId/toggle-hidden', adminController.toggleHidden);

// Score config
router.get('/score-config', adminController.getScoreConfig);
router.put('/score-config', adminController.updateScoreConfig);

module.exports = router;
