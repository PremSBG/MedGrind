const Comment = require('../models/Comment');
const User = require('../models/User');
const Question = require('../models/Question');
const AppError = require('../utils/AppError');

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

const addComment = async (questionId, userId, text) => {
  const question = await Question.findById(questionId);
  if (!question) throw new AppError('Question not found', 404);
  if (!text || text.trim().length === 0) throw new AppError('Comment text is required', 400);
  if (text.length > 1000) throw new AppError('Comment must not exceed 1000 characters', 400);

  const comment = await Comment.create({ question: questionId, author: userId, text: text.trim() });
  await comment.populate('author', 'name avatarUrl collegeName');
  return comment;
};

const getComments = async (questionId, { page = 1, limit = DEFAULT_LIMIT } = {}) => {
  const question = await Question.findById(questionId);
  if (!question) throw new AppError('Question not found', 404);

  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(MAX_LIMIT, Math.max(1, parseInt(limit)));
  const skip = (pageNum - 1) * limitNum;

  const [comments, total] = await Promise.all([
    Comment.find({ question: questionId, isDeleted: false })
      .populate('author', 'name avatarUrl collegeName role')
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limitNum),
    Comment.countDocuments({ question: questionId, isDeleted: false }),
  ]);

  return { comments, total, page: pageNum, limit: limitNum };
};

const deleteComment = async (commentId, userId, userRole) => {
  const comment = await Comment.findById(commentId);
  if (!comment) throw new AppError('Comment not found', 404);

  const isOwner = comment.author.toString() === userId;
  const isAdmin = userRole === 'admin';
  if (!isOwner && !isAdmin) throw new AppError('Not authorized to delete this comment', 403);

  comment.isDeleted = true;
  await comment.save();
  return { message: 'Comment deleted' };
};

module.exports = { addComment, getComments, deleteComment };
