const User = require('../models/User');
const { getPointValues } = require('../services/scoreConfigService');

// Fallback static values if DB not reachable
const FALLBACK_POINTS = {
  CORRECT_ANSWER: 10, ADD_QUESTION: 2, QUESTION_LIKED: 3, LIKE_REMOVED: -3,
  QUESTION_APPROVED: 5, APPROVAL_REMOVED: -5, QUESTION_DOWNVOTED: -3,
  DOWNVOTE_REMOVED: 3, QUESTION_AUTO_HIDDEN: -10, CHALLENGE_ACCEPTED: 7, DAILY_STREAK: 1,
};

const updatePoints = async (userId, action) => {
  let pointValues;
  try {
    pointValues = await getPointValues();
  } catch {
    pointValues = FALLBACK_POINTS;
  }

  const delta = pointValues[action];
  if (delta === undefined) throw new Error(`Unknown action: ${action}`);

  // Apply delta with atomic $inc, then enforce floor of 0
  await User.findByIdAndUpdate(userId, { $inc: { points: delta } });
  await User.findByIdAndUpdate(userId, [
    { $set: { points: { $max: ['$points', 0] } } }
  ]);
};

module.exports = { updatePoints, FALLBACK_POINTS };
