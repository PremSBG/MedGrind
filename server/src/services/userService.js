const UserRepository = require('../repositories/userRepository');
const User = require('../models/User');
const { updatePoints } = require('../utils/pointsEngine');
const AppError = require('../utils/AppError');
const { MAX_BIO_LENGTH, LEADERBOARD_DEFAULT_LIMIT } = require('../config/constants');

const defaultUserRepo = new UserRepository(User);

const getProfile = async (userId, { userRepository } = {}) => {
  const repo = userRepository || defaultUserRepo;
  const user = await repo.findById(userId, '-password');
  if (!user) throw new AppError('User not found', 404);
  return user;
};

const updateProfile = async (userId, data, { userRepository } = {}) => {
  const repo = userRepository || defaultUserRepo;
  const { name, collegeName, currentYear, bio, avatarUrl } = data;
  if (bio && bio.length > MAX_BIO_LENGTH) {
    throw new AppError(`Bio must not exceed ${MAX_BIO_LENGTH} characters`, 400);
  }
  if (currentYear && (currentYear < 1 || currentYear > 6)) {
    throw new AppError('Current year must be between 1 and 6', 400);
  }
  const updates = {};
  if (name) updates.name = name;
  if (collegeName) updates.collegeName = collegeName;
  if (currentYear) updates.currentYear = parseInt(currentYear, 10);
  if (bio !== undefined) updates.bio = bio;
  if (avatarUrl !== undefined) updates.avatarUrl = avatarUrl;

  const user = await repo.update(userId, updates);
  if (!user) throw new AppError('User not found', 404);
  return user;
};

const getLeaderboard = async (limit, { userRepository } = {}) => {
  const repo = userRepository || defaultUserRepo;
  const limitNum = Math.min(100, Math.max(1, parseInt(limit || LEADERBOARD_DEFAULT_LIMIT)));
  return repo.getLeaderboard(limitNum);
};

const updateStreak = async (userId, { userRepository } = {}) => {
  const repo = userRepository || defaultUserRepo;
  const user = await repo.findById(userId);
  if (!user) return;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = today.toISOString().slice(0, 10);

  if (!user.lastActiveDate) {
    await repo.update(userId, { streak: 1, lastActiveDate: today });
    return;
  }

  const last = new Date(user.lastActiveDate);
  last.setHours(0, 0, 0, 0);
  const lastStr = last.toISOString().slice(0, 10);

  if (lastStr === todayStr) return; // already updated today

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().slice(0, 10);

  if (lastStr === yesterdayStr) {
    await repo.update(userId, { streak: user.streak + 1, lastActiveDate: today });
    await updatePoints(userId, 'DAILY_STREAK');
  } else {
    await repo.update(userId, { streak: 1, lastActiveDate: today });
  }
};

module.exports = { getProfile, updateProfile, getLeaderboard, updateStreak };
