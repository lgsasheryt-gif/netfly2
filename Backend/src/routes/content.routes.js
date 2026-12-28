const express = require("express");
const Joi = require("joi");
const validate = require("../middlewares/validate.middleware");
const { authenticate } = require("../middlewares/auth.middleware");
const { requireRole } = require("../middlewares/role.middleware");
const controller = require("../controllers/content.controller");
const { GENRES, MATURITY_RATINGS } = require("../config/constants");
const contentListQuery = require("../validators/contentListQuery");

const router = express.Router();

const mediaFields = {
  videoUrl: Joi.string().allow(""),
  videoType: Joi.string().valid("hls", "mp4"),
  durationSeconds: Joi.number().min(0),
  localFile: Joi.string().allow(""),
};

const contentBody = Joi.object({
  type: Joi.string().valid("movie", "series").required(),
  title: Joi.string().min(1).max(200).required(),
  synopsis: Joi.string().max(2000).allow(""),
  genres: Joi.array().items(Joi.string().valid(...GENRES)),
  releaseYear: Joi.number().integer().min(1900).max(2100),
  maturityRating: Joi.string().valid(...MATURITY_RATINGS),
  ratingAverage: Joi.number().min(0).max(10),
  posterUrl: Joi.string().allow(""),
  backdropUrl: Joi.string().allow(""),
  trailerUrl: Joi.string().allow(""),
  isTrending: Joi.boolean(),
  isFeatured: Joi.boolean(),
  ...mediaFields,
});

const contentPatchBody = contentBody
  .fork(["type", "title"], (schema) => schema.optional())
  .min(1);

const episodeBody = Joi.object({
  episodeNumber: Joi.number().integer().min(1).required(),
  title: Joi.string().min(1).required(),
  synopsis: Joi.string().allow(""),
  ...mediaFields,
});

// Read endpoints are open to any authenticated user.
router.get("/", authenticate, validate({ query: contentListQuery }), controller.list);
router.get("/trending", authenticate, controller.trending);
router.get("/featured", authenticate, controller.featured);
router.get(
  "/:idOrSlug",
  authenticate,
  validate({ params: Joi.object({ idOrSlug: Joi.string().min(1).required() }) }),
  controller.getOne
);

// Write endpoints are admin only.
router.post("/", authenticate, requireRole("admin"), validate({ body: contentBody }), controller.create);
router.patch(
  "/:contentId",
  authenticate,
  requireRole("admin"),
  validate({
    params: Joi.object({ contentId: Joi.string().hex().length(24).required() }),
    body: contentPatchBody,
  }),
  controller.update
);
router.delete(
  "/:contentId",
  authenticate,
  requireRole("admin"),
  validate({ params: Joi.object({ contentId: Joi.string().hex().length(24).required() }) }),
  controller.remove
);
router.post(
  "/:contentId/seasons",
  authenticate,
  requireRole("admin"),
  validate({
    params: Joi.object({ contentId: Joi.string().hex().length(24).required() }),
    body: Joi.object({
      seasonNumber: Joi.number().integer().min(1).required(),
      title: Joi.string().allow(""),
    }),
  }),
  controller.addSeason
);
router.post(
  "/:contentId/seasons/:seasonNumber/episodes",
  authenticate,
  requireRole("admin"),
  validate({
    params: Joi.object({
      contentId: Joi.string().hex().length(24).required(),
      seasonNumber: Joi.number().integer().min(1),
    }),
    body: episodeBody,
  }),
  controller.addEpisode
);

module.exports = router;
