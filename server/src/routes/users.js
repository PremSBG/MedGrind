const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const userController = require('../controllers/userController');

router.use(auth);

router.get('/leaderboard', userController.getLeaderboard);
router.put('/profile', userController.updateProfile);
router.get('/:id', userController.getProfile);

module.exports = router;
