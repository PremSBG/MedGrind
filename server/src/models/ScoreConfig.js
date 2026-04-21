const mongoose = require('mongoose');

// Single-document config for point values. Admin can modify via API.
const scoreConfigSchema = new mongoose.Schema({
  singleton: { type: String, default: 'default', unique: true },
  points: {
    CORRECT_ANSWER:       { type: Number, default: 10 },
    ADD_QUESTION:         { type: Number, default: 2 },
    QUESTION_LIKED:       { type: Number, default: 3 },
    LIKE_REMOVED:         { type: Number, default: -3 },
    QUESTION_APPROVED:    { type: Number, default: 5 },
    APPROVAL_REMOVED:     { type: Number, default: -5 },
    QUESTION_DOWNVOTED:   { type: Number, default: -3 },
    DOWNVOTE_REMOVED:     { type: Number, default: 3 },
    QUESTION_AUTO_HIDDEN: { type: Number, default: -10 },
    CHALLENGE_ACCEPTED:   { type: Number, default: 7 },
    DAILY_STREAK:         { type: Number, default: 1 },
  },
  descriptions: {
    CORRECT_ANSWER:       { type: String, default: 'Awarded when you answer a question correctly' },
    ADD_QUESTION:         { type: String, default: 'Awarded when you add a new question to the bank' },
    QUESTION_LIKED:       { type: String, default: 'Awarded to question author when their question is liked' },
    LIKE_REMOVED:         { type: String, default: 'Deducted from question author when a like is removed' },
    QUESTION_APPROVED:    { type: String, default: 'Awarded to question author when their question is approved' },
    APPROVAL_REMOVED:     { type: String, default: 'Deducted from question author when approval is removed' },
    QUESTION_DOWNVOTED:   { type: String, default: 'Deducted from question author when their question is downvoted' },
    DOWNVOTE_REMOVED:     { type: String, default: 'Restored when a downvote is removed' },
    QUESTION_AUTO_HIDDEN: { type: String, default: 'Deducted when question is hidden due to net downvotes ≥ 5' },
    CHALLENGE_ACCEPTED:   { type: String, default: 'Awarded to challenger when their challenge is accepted by community' },
    DAILY_STREAK:         { type: String, default: 'Awarded for maintaining a daily login streak' },
  },
  lastUpdatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('ScoreConfig', scoreConfigSchema);
