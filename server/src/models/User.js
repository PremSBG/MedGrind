const mongoose = require('mongoose');
const { MAX_BIO_LENGTH } = require('../config/constants');

const userSchema = new mongoose.Schema({
  firebaseUid:      { type: String, required: true, unique: true },
  name:             { type: String, required: true, trim: true },
  email:            { type: String, required: true, unique: true, lowercase: true, trim: true },
  collegeName:      { type: String, required: true, trim: true },
  currentYear:      { type: Number, required: true, min: 1, max: 6 },
  bio:              { type: String, default: '', maxlength: MAX_BIO_LENGTH },
  avatarUrl:        { type: String, default: '' },
  role:             { type: String, enum: ['user', 'admin'], default: 'user' },
  isBlocked:        { type: Boolean, default: false },
  blockedReason:    { type: String, default: '' },
  points:           { type: Number, default: 0, min: 0 },
  questionsAdded:   { type: Number, default: 0 },
  questionsAnswered:{ type: Number, default: 0 },
  correctAnswers:   { type: Number, default: 0 },
  streak:           { type: Number, default: 0 },
  lastActiveDate:   { type: Date, default: null },
}, { timestamps: true });

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ firebaseUid: 1 }, { unique: true });
userSchema.index({ points: -1 });

userSchema.methods.toJSON = function() {
  const obj = this.toObject();
  return obj;
};

module.exports = mongoose.model('User', userSchema);
