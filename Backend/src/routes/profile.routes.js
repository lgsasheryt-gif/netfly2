const express = require("express");
const Joi = require("joi");
const validate = require("../middlewares/validate.middleware");
const { authenticate } = require("../middlewares/auth.middleware");
const controller = require("../controllers/profile.controller");
const { MATURITY_RATINGS } = require("../config/constants");

const router = express.Router();

const profileBody = Joi.object({
  name: Joi.string().min(1).max(32),
  avatarUrl: Joi.string().uri({ allowRelative: true }).allow(""),
  maturityRating: Joi.string().valid(...MATURITY_RATINGS),
  language: Joi.string().max(8),
  isKids: Joi.boolean(),
  pin: Joi.string().pattern(/^\d{4}$/).allow(null),
})
  .min(1)
  .unknown(true);

router.use(authenticate);

router.get("/", controller.list);

router.post(
  "/",
  validate({
    body: Joi.object({
      name: Joi.string().min(1).max(32).required(),
      avatarUrl: Joi.string().uri({ allowRelative: true }).allow(""),
      maturityRating: Joi.string().valid(...MATURITY_RATINGS),
      language: Joi.string().max(8),
      isKids: Joi.boolean(),
      pin: Joi.string().pattern(/^\d{4}$/).allow(null, ""),
    }),
  }),
  controller.create
);

router.patch(
  "/:profileId",
  validate({
    params: Joi.object({ profileId: Joi.string().hex().length(24).required() }),
    body: profileBody,
  }),
  controller.update
);

router.delete(
  "/:profileId",
  validate({
    params: Joi.object({ profileId: Joi.string().hex().length(24).required() }),
  }),
  controller.remove
);

module.exports = router;
