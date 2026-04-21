const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  question:  { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
  author:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text:      { type: String, required: true, maxlength: 1000, trim: true },
  isDeleted: { type: Boolean, default: false },
}, { timestamps: true });

commentSchema.index({ question: 1, createdAt: 1 });
commentSchema.index({ author: 1 });

module.exports = mongoose.model('Comment', commentSchema);
