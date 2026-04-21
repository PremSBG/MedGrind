const { verifyIdToken } = require('../config/firebase');
const User = require('../models/User');
const { updateStreak } = require('../services/userService');

const streakCache = new Map();

const auth = async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  const idToken = header.split(' ')[1];

  try {
    const decoded = await verifyIdToken(idToken);
    const user = await User.findOne({ firebaseUid: decoded.uid });

    if (!user) {
      return res.status(401).json({ error: 'User not found. Please complete profile setup.' });
    }

    if (user.isBlocked) {
      return res.status(403).json({ error: `Account blocked: ${user.blockedReason || 'Contact admin'}` });
    }

    req.user = { id: user._id.toString(), email: user.email, role: user.role, firebaseUid: decoded.uid };

    // Streak update once per user per day
    const today = new Date().toISOString().slice(0, 10);
    if (streakCache.get(user._id.toString()) !== today) {
      streakCache.set(user._id.toString(), today);
      updateStreak(user._id.toString()).catch(() => {});
    }

    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

module.exports = auth;
module.exports.adminOnly = adminOnly;
