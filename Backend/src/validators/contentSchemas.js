const Joi = require("joi");
const { CONTENT_TYPES, MATURITY_RATINGS } = require("../config/constants");

const episodeSchema = Joi.object({
  episodeNumber: Joi.number().required(),
  title:         Joi.string().required(),
  description:   Joi.string().allow(""),
  duration:      Joi.number().default(0),
  streamUrl:     Joi.string().uri().allow(""),
  thumbnail:     Joi.string().allow(""),
  releaseDate:   Joi.date().allow(null),
});

const seasonSchema = Joi.object({
  seasonNumber: Joi.number().required(),
  title:        Joi.string().allow(""),
  episodes:     Joi.array().items(episodeSchema).default([]),
});

const createContentSchema = Joi.object({
  title:         Joi.string().min(1).max(200).required(),
  description:   Joi.string().allow(""),
  type:          Joi.string().valid(...Object.values(CONTENT_TYPES)).required(),
  genres:        Joi.array().items(Joi.string()).default([]),
  releaseYear:   Joi.number().integer().min(1888).max(new Date().getFullYear() + 2),
  maturityRating: Joi.string().valid(...MATURITY_RATINGS).default("PG-13"),
  rating:        Joi.number().min(0).max(10).default(0),
  duration:      Joi.number().default(0),
  poster:        Joi.string().allow(""),
  backdrop:      Joi.string().allow(""),
  trailerUrl:    Joi.string().uri().allow(""),
  streamUrl:     Joi.string().allow(""),
  seasons:       Joi.array().items(seasonSchema).default([]),
  cast:          Joi.array().items(Joi.string()).default([]),
  director:      Joi.string().allow(""),
  language:      Joi.string().default("en"),
  isFeatured:    Joi.boolean().default(false),
  isTrending:    Joi.boolean().default(false),
  isPublished:   Joi.boolean().default(false),
  tmdbId:        Joi.number().allow(null),
});

const updateContentSchema = createContentSchema.fork(
  ["title", "type"],
  (schema) => schema.optional()
);

module.exports = { createContentSchema, updateContentSchema };
