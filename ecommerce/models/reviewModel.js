const { query } = require("../config/database");

async function createReview(memberId, productId, rating, reviewText) {
  const result = await query(
    "SELECT id FROM public.create_review($1, $2, $3, $4)",
    [memberId, productId, rating, reviewText]
  );
  return result.rows[0];
}

async function getReviews(memberId) {
  const result = await query(
    `SELECT review.id, review.product_id, product.name AS product_name,
            review.rating, review.review_text
     FROM public.get_reviews($1) AS review
     JOIN public.product AS product ON product.id = review.product_id
     ORDER BY review.updated_at DESC, review.id DESC`,
    [memberId]
  );
  return result.rows;
}

module.exports = { createReview, getReviews };
