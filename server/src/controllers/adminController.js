const adminService = require('../services/adminService');
const scoreConfigService = require('../services/scoreConfigService');

// Users
const getUsers = async (req, res, next) => {
  try {
    const result = await adminService.getAllUsers(req.query.page, req.query.limit);
    res.json(result);
  } catch (err) { next(err); }
};

const blockUser = async (req, res, next) => {
  try {
    const user = await adminService.blockUser(req.params.userId, req.body.reason, req.user.id);
    res.json({ user });
  } catch (err) { next(err); }
};

const unblockUser = async (req, res, next) => {
  try {
    const user = await adminService.unblockUser(req.params.userId);
    res.json({ user });
  } catch (err) { next(err); }
};

const setRole = async (req, res, next) => {
  try {
    const user = await adminService.setUserRole(req.params.userId, req.body.role, req.user.id);
    res.json({ user });
  } catch (err) { next(err); }
};

// Questions
const getQuestions = async (req, res, next) => {
  try {
    const result = await adminService.adminGetQuestions(req.query);
    res.json(result);
  } catch (err) { next(err); }
};

const editQuestion = async (req, res, next) => {
  try {
    const question = await adminService.adminEditQuestion(req.params.questionId, req.body);
    res.json({ question });
  } catch (err) { next(err); }
};

const deleteQuestion = async (req, res, next) => {
  try {
    const result = await adminService.adminDeleteQuestion(req.params.questionId);
    res.json(result);
  } catch (err) { next(err); }
};

const toggleHidden = async (req, res, next) => {
  try {
    const question = await adminService.adminToggleHidden(req.params.questionId);
    res.json({ question });
  } catch (err) { next(err); }
};

// Score config
const getScoreConfig = async (req, res, next) => {
  try {
    const config = await scoreConfigService.getConfig();
    res.json({ config });
  } catch (err) { next(err); }
};

const updateScoreConfig = async (req, res, next) => {
  try {
    const config = await scoreConfigService.updateConfig(req.body, req.user.id);
    res.json({ config });
  } catch (err) { next(err); }
};

module.exports = { getUsers, blockUser, unblockUser, setRole, getQuestions, editQuestion, deleteQuestion, toggleHidden, getScoreConfig, updateScoreConfig };
