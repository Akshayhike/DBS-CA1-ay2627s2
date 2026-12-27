const express = require("express");
const commentController = require("../controllers/commentController");
const { verifyToken } = require("../middleware/auth");

const router = express.Router();
router.post("/create", verifyToken, commentController.createComment);
router.delete("/delete/:id", verifyToken, commentController.deleteComment);

module.exports = router;
