const express = require("express");
const Joi = require("joi");
const validate = require("../middlewares/validate.middleware");
const { authenticate } = require("../middlewares/auth.middleware");
const controller = require("../controllers/subscription.controller");

const router = express.Router();

router.use(authenticate);

router.get("/plans", controller.plans);
router.get("/", controller.getMine);
router.post(
  "/upgrade",
  validate({
    body: Joi.object({
      plan: Joi.string().valid("free", "standard", "premium").required(),
    }),
  }),
  controller.upgrade
);
router.post("/cancel", controller.cancel);

module.exports = router;
