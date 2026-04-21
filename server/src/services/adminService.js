const UserRepository = require('../repositories/userRepository');
const QuestionRepository = require('../repositories/questionRepository');
const User = require('../models/User');
const Question = require('../models/Question');
const AppError = require('../utils/AppError');

const userRepo = new UserRepository(User);
const questionRepo = new QuestionRepository(Question);

// --- User management ---
const getAllUsers = async (page, limit) => {
  return userRepo.getAllUsers(page, limit);
};

const blockUser = async (targetUserId, reason, adminUserId) => {
  if (targetUserId === adminUserId) throw new AppError('Cannot block yourself', 400);
  const user = await userRepo.blockUser(targetUserId, reason, true);
  if (!user) throw new AppError('User not found', 404);
  return user;
};

const unblockUser = async (targetUserId) => {
  const user = await userRepo.blockUser(targetUserId, '', false);
  if (!user) throw new AppError('User not found', 404);
  return user;
};

const setUserRole = async (targetUserId, role, adminUserId) => {
  if (!['user', 'admin'].includes(role)) throw new AppError('Invalid role', 400);
  if (targetUserId === adminUserId && role !== 'admin') throw new AppError('Cannot demote yourself', 400);
  const user = await userRepo.setRole(targetUserId, role);
  if (!user) throw new AppError('User not found', 404);
  return user;
};

// --- Question management ---
const adminGetQuestions = async ({ page = 1, limit = 20, subject, difficulty, hidden } = {}) => {
  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
  const skip = (pageNum - 1) * limitNum;
  const query = {};
  if (subject) query.subject = subject;
  if (difficulty) query.difficulty = difficulty;
  if (hidden === 'true') query.isHidden = true;
  if (hidden === 'false') query.isHidden = false;

  const [questions, total] = await Promise.all([
    Question.find(query).populate('author', 'name email').sort({ createdAt: -1 }).skip(skip).limit(limitNum),
    Question.countDocuments(query),
  ]);
  return { questions, total, page: pageNum, limit: limitNum };
};

const adminEditQuestion = async (questionId, updates) => {
  const allowed = ['questionText', 'options', 'correctOptions', 'subject', 'difficulty', 'explanation', 'isHidden'];
  const safeUpdates = {};
  for (const key of allowed) {
    if (updates[key] !== undefined) safeUpdates[key] = updates[key];
  }
  if (safeUpdates.correctOptions) {
    safeUpdates.questionType = safeUpdates.correctOptions.length === 1 ? 'single' : 'multiple';
  }
  const question = await Question.findByIdAndUpdate(questionId, safeUpdates, { new: true, runValidators: true });
  if (!question) throw new AppError('Question not found', 404);
  return question;
};

const adminDeleteQuestion = async (questionId) => {
  const question = await Question.findByIdAndDelete(questionId);
  if (!question) throw new AppError('Question not found', 404);
  return { message: 'Question deleted' };
};

const adminToggleHidden = async (questionId) => {
  const question = await Question.findById(questionId);
  if (!question) throw new AppError('Question not found', 404);
  question.isHidden = !question.isHidden;
  await question.save();
  return question;
};

module.exports = { getAllUsers, blockUser, unblockUser, setUserRole, adminGetQuestions, adminEditQuestion, adminDeleteQuestion, adminToggleHidden };
