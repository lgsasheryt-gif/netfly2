const express = require("express");
const Joi = require("joi");
const validate = require("../middlewares/validate.middleware");
const { authenticate } = require("../middlewares/auth.middleware");
const authLimiter = require("../middlewares/rateLimiter.middleware").authLimiter;
const controller = require("../controllers/auth.controller");

const router = express.Router();

const credentials = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).max(72).required(),
});

router.post(
  "/register",
  authLimiter,
  validate({
    body: credentials.keys({
      name: Joi.string().min(2).max(60).required(),
    }),
  }),
  controller.register
);

router.post("/login", authLimiter, validate({ body: credentials }), controller.login);

router.post(
  "/refresh",
  validate({ body: Joi.object({ refreshToken: Joi.string().required() }) }),
  controller.refresh
);

router.post(
  "/logout",
  authenticate,
  validate({ body: Joi.object({ refreshToken: Joi.string().required() }) }),
  controller.logout
);

router.get("/me", authenticate, controller.me);

module.exports = router;
