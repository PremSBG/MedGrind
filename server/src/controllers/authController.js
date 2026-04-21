const authService = require('../services/authService');

const register = async (req, res, next) => {
  try {
    const { firebaseUid, name, email, collegeName, currentYear, avatarUrl } = req.body;
    const user = await authService.registerProfile({ firebaseUid, name, email, collegeName, currentYear, avatarUrl });
    res.status(201).json({ user });
  } catch (err) { next(err); }
};

const getMe = async (req, res, next) => {
  try {
    const user = await authService.getMe(req.user.firebaseUid);
    res.json({ user });
  } catch (err) { next(err); }
};

const checkProfile = async (req, res, next) => {
  try {
    // Called right after Firebase sign-in, before full auth middleware
    const { firebaseUid } = req.body;
    if (!firebaseUid) return res.status(400).json({ error: 'firebaseUid required' });
    const result = await authService.checkProfileExists(firebaseUid);
    res.json(result);
  } catch (err) { next(err); }
};

module.exports = { register, getMe, checkProfile };
