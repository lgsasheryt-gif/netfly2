const express = require("express");
const Joi = require("joi");
const validate = require("../middlewares/validate.middleware");
const { authenticate } = require("../middlewares/auth.middleware");
const { resolveProfile } = require("../middlewares/profile.middleware");
const {
  requireActiveSubscription,
  planCanStream,
} = require("../middlewares/subscription.middleware");
const controller = require("../controllers/stream.controller");

const router = express.Router();

// Token grants are verified inside the controller, so /play needs no session.
router.get(
  "/:contentId/play",
  validate({ query: Joi.object({ token: Joi.string().required() }) }),
  controller.play
);

router.get(
  "/:contentId",
  authenticate,
  resolveProfile,
  requireActiveSubscription,
  planCanStream,
  validate({
    params: Joi.object({ contentId: Joi.string().hex().length(24).required() }),
    query: Joi.object({
      season: Joi.number().integer().min(1),
      episode: Joi.number().integer().min(1),
    }),
  }),
  controller.getStreamInfo
);

module.exports = router;
