const express = require("express");
const Joi = require("joi");
const validate = require("../middlewares/validate.middleware");
const { authenticate } = require("../middlewares/auth.middleware");
const { resolveProfile } = require("../middlewares/profile.middleware");
const controller = require("../controllers/history.controller");

const router = express.Router();

const progressBody = Joi.object({
  season: Joi.number().integer().min(1),
  episode: Joi.number().integer().min(1),
  resumeAt: Joi.number().min(0).required(),
  durationSeconds: Joi.number().min(0),
});

const episodeRef = Joi.object({
  season: Joi.number().integer().min(1),
  episode: Joi.number().integer().min(1),
});

const contentParams = Joi.object({
  contentId: Joi.string().hex().length(24).required(),
});

router.use(authenticate, resolveProfile);

router.get("/continue", controller.continueWatching);
router.get("/", controller.listHistory);
router.put("/:contentId/progress", validate({ params: contentParams, body: progressBody }), controller.saveProgress);
router.patch("/:contentId/complete", validate({ params: contentParams, body: episodeRef }), controller.markCompleted);

module.exports = router;
