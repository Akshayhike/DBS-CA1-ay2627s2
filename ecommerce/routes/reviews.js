const express = require("express");
const reviewController = require("../controllers/reviewController");
const { verifyToken } = require("../middleware/auth");

const router = express.Router();
router.post("/create", verifyToken, reviewController.createReview);
router.get("/retrieve/all", verifyToken, reviewController.getReviews);

module.exports = router;
