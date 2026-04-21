class UserRepository {
  constructor(UserModel) {
    this.model = UserModel;
  }

  async findById(id, projection) {
    return this.model.findById(id, projection);
  }

  async findOne(query) {
    return this.model.findOne(query);
  }

  async findByEmail(email) {
    return this.model.findOne({ email: email.toLowerCase() });
  }

  async findByFirebaseUid(uid) {
    return this.model.findOne({ firebaseUid: uid });
  }

  async create(data) {
    const user = new this.model(data);
    return user.save();
  }

  async update(id, data) {
    return this.model.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  }

  async incrementFields(id, fields) {
    return this.model.findByIdAndUpdate(id, { $inc: fields }, { new: true });
  }

  async getLeaderboard(limit = 50) {
    return this.model.find({ isBlocked: false })
      .sort({ points: -1 })
      .limit(limit)
      .select('name collegeName points correctAnswers questionsAdded streak avatarUrl');
  }

  async getAllUsers(page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [users, total] = await Promise.all([
      this.model.find().skip(skip).limit(limit).sort({ createdAt: -1 }),
      this.model.countDocuments(),
    ]);
    return { users, total };
  }

  async blockUser(id, reason, blocked) {
    return this.model.findByIdAndUpdate(id, { isBlocked: blocked, blockedReason: reason || '' }, { new: true });
  }

  async setRole(id, role) {
    return this.model.findByIdAndUpdate(id, { role }, { new: true });
  }
}

module.exports = UserRepository;
