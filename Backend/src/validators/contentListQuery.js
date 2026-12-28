const Joi = require("joi");
const { GENRES, MATURITY_RATINGS } = require("../config/constants");

module.exports = Joi.object({
  type: Joi.string().valid("movie", "series"),
  genre: Joi.string().valid(...GENRES),
  year: Joi.number().integer().min(1900).max(2100),
  minRating: Joi.number().min(0).max(10),
  maturity: Joi.string().valid(...MATURITY_RATINGS),
  search: Joi.string().max(120).allow(""),
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(50),
});
