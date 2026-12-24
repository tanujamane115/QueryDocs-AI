
const express = require("express");
const router = express.Router();

const {
  register,
  login,
  getMe
} = require("../controllers/authController");

const authMiddleware = require("../middleware/authMiddleware");

// Signup
router.post("/register", register);

// Login
router.post("/login", login);

// Get logged-in user
router.get("/me", authMiddleware, getMe);

module.exports = router;
