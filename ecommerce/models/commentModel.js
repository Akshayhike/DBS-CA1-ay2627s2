const { query } = require("../config/database");

async function createComment(memberId, reviewId, commentText, parentCommentId) {
  // Include the username so the page can display the saved reply immediately.
  const result = await query(
    `SELECT c.id, c.review_id, c.member_id, m.username, c.parent_comment_id, c.comment_text
     FROM public.create_comment($1, $2, $3, $4) AS c
     JOIN public.member AS m ON m.id = c.member_id`,
    [memberId, reviewId, commentText, parentCommentId]
  );
  return result.rows[0];
}

async function deleteComment(memberId, commentId) {
  const result = await query("SELECT public.delete_comment($1, $2) AS id", [memberId, commentId]);
  return result.rows[0];
}

module.exports = { createComment, deleteComment };
