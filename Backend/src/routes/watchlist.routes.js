const express = require("express");
const Joi = require("joi");
const validate = require("../middlewares/validate.middleware");
const { authenticate } = require("../middlewares/auth.middleware");
const { resolveProfile } = require("../middlewares/profile.middleware");
const controller = require("../controllers/watchlist.controller");

const router = express.Router();

const idParams = Joi.object({
  contentId: Joi.string().hex().length(24).required(),
});

router.use(authenticate, resolveProfile);

router.post("/:contentId", validate({ params: idParams }), controller.add);
router.delete("/:contentId", validate({ params: idParams }), controller.remove);
router.get("/", controller.list);

module.exports = router;
