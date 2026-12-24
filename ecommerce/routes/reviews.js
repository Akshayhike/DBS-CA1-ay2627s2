const express = require("express");
const reviewController = require("../controllers/reviewController");
const { verifyToken } = require("../middleware/auth");

const router = express.Router();
router.param("id", reviewController.validateReviewId);

router.post("/create", verifyToken, reviewController.createReview);
router.get("/retrieve/all", verifyToken, reviewController.getReviews);
router.get("/retrieve/:id", verifyToken, reviewController.getReview);
router.put("/update/:id", verifyToken, reviewController.updateReview);
router.delete("/delete/:id", verifyToken, reviewController.deleteReview);

module.exports = router;
