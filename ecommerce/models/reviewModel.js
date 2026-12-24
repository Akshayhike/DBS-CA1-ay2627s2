const { query } = require("../config/database");

async function createReview(memberId, productId, rating, reviewText) {
  const result = await query(
    "SELECT id FROM public.create_review($1, $2, $3, $4)",
    [memberId, productId, rating, reviewText]
  );
  return result.rows[0];
}

async function getReviews(memberId, reviewId = null) {
  const result = await query(
    `SELECT review.id, review.product_id, product.name AS product_name,
            review.rating, review.review_text
     FROM public.get_reviews($1) AS review
     JOIN public.product AS product ON product.id = review.product_id
     WHERE ($2::integer IS NULL OR review.id = $2)
     ORDER BY review.updated_at DESC, review.id DESC`,
    [memberId, reviewId]
  );
  return result.rows;
}

async function updateReview(memberId, reviewId, rating, reviewText) {
  const result = await query(
    "SELECT id FROM public.update_review($1, $2, $3, $4)",
    [memberId, reviewId, rating, reviewText]
  );
  return result.rows[0];
}

async function deleteReview(memberId, reviewId) {
  const result = await query(
    "SELECT public.delete_review($1, $2) AS id",
    [memberId, reviewId]
  );
  return result.rows[0];
}

module.exports = { createReview, getReviews, updateReview, deleteReview };
