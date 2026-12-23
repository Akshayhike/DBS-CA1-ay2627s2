const reviewModel = require("../models/reviewModel");

async function createReview(req, res) {
  const { productId, rating, reviewText } = req.body || {};
  if (!Number.isInteger(productId) || productId < 1 || productId > 2147483647) {
    return res.status(400).json({ success: false, message: "Select a valid product." });
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || typeof reviewText !== "string" || !reviewText.trim()) {
    return res.status(400).json({ success: false, message: "Enter a rating from 1 to 5 and some review text." });
  }

  try {
    // The verified token supplies the author of the review.
    const review = await reviewModel.createReview(req.user.id, productId, rating, reviewText.trim());
    return res.status(201).json({ success: true, review });
  } catch (err) {
    if (err.code === "P0001") {
      return res.status(403).json({
        success: false,
        message: "You can only review a product from a completed purchase.",
      });
    }
    console.error(err);
    return res.status(500).json({ success: false, message: "Could not save the review." });
  }
}

async function getReviews(req, res) {
  try {
    const reviews = await reviewModel.getReviews(req.user.id);
    return res.json({ success: true, reviews });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Could not load your reviews." });
  }
}

module.exports = { createReview, getReviews };
