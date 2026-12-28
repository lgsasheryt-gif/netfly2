const express = require("express");
const { register, login, getMe, updateMe, deleteMe } = require("../controllers/userController");
const { protect } = require("../middleware/authMiddleware");
const { authLimiter } = require("../middleware/rateLimitMiddleware");
const { registerRules, loginRules, validate } = require("../middleware/validateMiddleware");

const router = express.Router();

// Public routes (with rate limit + validation)
router.post("/register", authLimiter, registerRules, validate, register);
router.post("/login",    authLimiter, loginRules,    validate, login);

// Protected routes
router.get("/me",    protect, getMe);
router.put("/me",    protect, updateMe);
router.delete("/me", protect, deleteMe);

module.exports = router;
