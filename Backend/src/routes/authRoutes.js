const express  = require("express");
const ctrl     = require("../controllers/authController");
const { protect }   = require("../middlewares/authGuard");
const { authLimiter } = require("../middlewares/rateLimiter");
const validate  = require("../middlewares/validate");
const { registerSchema, loginSchema } = require("../validators/authSchemas");

const router = express.Router();

router.post("/register", authLimiter, validate(registerSchema), ctrl.register);
router.post("/login",    authLimiter, validate(loginSchema),    ctrl.login);
router.post("/refresh",  ctrl.refreshToken);
router.post("/logout",   protect, ctrl.logout);
router.get("/me",        protect, ctrl.getMe);

module.exports = router;
