const commentModel = require("../models/commentModel");

function isValidId(value) {
  return Number.isInteger(value) && value > 0 && value <= 2147483647;
}

function handleCommentError(err, res) {
  // PostgreSQL reports a missing row, invalid text, or a discussion rule violation.
  if (err.code === "P0002") {
    return res.status(404).json({ success: false, message: err.message });
  }
  if (err.code === "22023") {
    return res.status(400).json({ success: false, message: err.message });
  }
  if (err.code === "P0001") {
    return res.status(409).json({ success: false, message: err.message });
  }
  console.error(err);
  return res.status(500).json({ success: false, message: "Could not process the comment. Please try again." });
}

async function createComment(req, res) {
  const { reviewId, commentText, parentCommentId = null } = req.body || {};
  if (!isValidId(reviewId) || (parentCommentId !== null && !isValidId(parentCommentId))) {
    return res.status(400).json({ success: false, message: "Invalid review or parent comment ID." });
  }
  if (typeof commentText !== "string" || !commentText.trim()) {
    return res.status(400).json({ success: false, message: "Enter some comment text." });
  }

  try {
    // Only the verified login token identifies the writer.
    const comment = await commentModel.createComment(req.user.id, reviewId, commentText.trim(), parentCommentId);
    return res.status(201).json({ success: true, comment });
  } catch (err) {
    return handleCommentError(err, res);
  }
}

async function deleteComment(req, res) {
  const commentId = Number(req.params.id);
  if (!isValidId(commentId)) {
    return res.status(400).json({ success: false, message: "Invalid comment ID." });
  }
  try {
    const comment = await commentModel.deleteComment(req.user.id, commentId);
    return res.json({ success: true, comment });
  } catch (err) {
    return handleCommentError(err, res);
  }
}

module.exports = { createComment, deleteComment };
