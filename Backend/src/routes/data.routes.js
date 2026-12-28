const express = require("express");
const validate = require("../middlewares/validate.middleware");
const { authenticate } = require("../middlewares/auth.middleware");
const controller = require("../controllers/content.controller");
const contentListQuery = require("../validators/contentListQuery");

const router = express.Router();

router.get(
  "/",
  authenticate,
  validate({ query: contentListQuery }),
  controller.list
);

module.exports = router;
