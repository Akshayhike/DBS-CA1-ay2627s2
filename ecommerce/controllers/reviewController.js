const reviewModel = require("../models/reviewModel");

function isValidId(id) {
  return Number.isInteger(id) && id > 0 && id <= 2147483647;
}

function isValidReview(rating, reviewText) {
  return Number.isInteger(rating) && rating >= 1 && rating <= 5
    && typeof reviewText === "string" && reviewText.trim().length > 0;
}

async function createReview(req, res) {
  const { productId, rating, reviewText } = req.body || {};
  if (!isValidId(productId)) {
    return res.status(400).json({ success: false, message: "Select a valid product." });
  }
  if (!isValidReview(rating, reviewText)) {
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

function handleReviewError(err, res) {
  // The database raises NO_DATA_FOUND for both missing and other members' reviews.
  if (err.code === "P0002") {
    return res.status(404).json({ success: false, message: "Review not found." });
  }
  console.error(err);
  return res.status(500).json({ success: false, message: "Could not process this review. Please try again." });
}

function validateReviewId(req, res, next, id) {
  const reviewId = Number(id);
  if (!isValidId(reviewId)) {
    return res.status(400).json({ success: false, message: "Invalid review ID." });
  }
  req.reviewId = reviewId;
  next();
}

async function getReview(req, res) {
  try {
    const [review] = await reviewModel.getReviews(req.user.id, req.reviewId);
    if (!review) {
      return res.status(404).json({ success: false, message: "Review not found." });
    }
    return res.json({ success: true, review });
  } catch (err) {
    return handleReviewError(err, res);
  }
}

async function updateReview(req, res) {
  const { rating, reviewText } = req.body || {};
  if (!isValidReview(rating, reviewText)) {
    return res.status(400).json({ success: false, message: "Enter a rating from 1 to 5 and some review text." });
  }
  try {
    const review = await reviewModel.updateReview(req.user.id, req.reviewId, rating, reviewText.trim());
    return res.json({ success: true, review });
  } catch (err) {
    return handleReviewError(err, res);
  }
}

async function deleteReview(req, res) {
  try {
    const review = await reviewModel.deleteReview(req.user.id, req.reviewId);
    return res.json({ success: true, review });
  } catch (err) {
    return handleReviewError(err, res);
  }
}

module.exports = { createReview, getReviews, validateReviewId, getReview, updateReview, deleteReview };
