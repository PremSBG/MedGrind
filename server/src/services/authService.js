const UserRepository = require('../repositories/userRepository');
const User = require('../models/User');
const AppError = require('../utils/AppError');

const defaultUserRepo = new UserRepository(User);

// Register / first-time profile setup after Firebase sign-in
const registerProfile = async ({ firebaseUid, name, email, collegeName, currentYear, avatarUrl }, { userRepository } = {}) => {
  const repo = userRepository || defaultUserRepo;

  if (!firebaseUid || !name || !email || !collegeName || currentYear === undefined) {
    throw new AppError('All fields are required: name, email, collegeName, currentYear', 400);
  }
  if (currentYear < 1 || currentYear > 6) {
    throw new AppError('Current year must be between 1 and 6', 400);
  }

  const existing = await repo.findOne({ firebaseUid });
  if (existing) {
    return existing;
  }

  const user = await repo.create({
    firebaseUid,
    name,
    email: email.toLowerCase().trim(),
    collegeName,
    currentYear: parseInt(currentYear, 10),
    avatarUrl: avatarUrl || '',
    role: 'user',
  });

  return user;
};

// Get current user by firebaseUid
const getMe = async (firebaseUid, { userRepository } = {}) => {
  const repo = userRepository || defaultUserRepo;
  const user = await repo.findOne({ firebaseUid });
  if (!user) throw new AppError('User not found', 404);
  return user;
};

// Check if profile is complete (used after Firebase sign-in)
const checkProfileExists = async (firebaseUid, { userRepository } = {}) => {
  const repo = userRepository || defaultUserRepo;
  const user = await repo.findOne({ firebaseUid });
  return { exists: !!user, user: user || null };
};

module.exports = { registerProfile, getMe, checkProfileExists };
