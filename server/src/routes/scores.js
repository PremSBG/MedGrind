const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const scoreConfigService = require('../services/scoreConfigService');

// Public score doc - any authenticated user can read
router.get('/', auth, async (req, res, next) => {
  try {
    const config = await scoreConfigService.getConfig();
    res.json({ config });
  } catch (err) { next(err); }
});

module.exports = router;
