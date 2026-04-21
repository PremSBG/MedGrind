const commentService = require('../services/commentService');

const addComment = async (req, res, next) => {
  try {
    const comment = await commentService.addComment(req.params.id, req.user.id, req.body.text);
    res.status(201).json({ comment });
  } catch (err) { next(err); }
};

const getComments = async (req, res, next) => {
  try {
    const result = await commentService.getComments(req.params.id, req.query);
    res.json(result);
  } catch (err) { next(err); }
};

const deleteComment = async (req, res, next) => {
  try {
    const result = await commentService.deleteComment(req.params.commentId, req.user.id, req.user.role);
    res.json(result);
  } catch (err) { next(err); }
};

module.exports = { addComment, getComments, deleteComment };
