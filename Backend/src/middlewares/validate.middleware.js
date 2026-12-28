const ApiError = require("../utils/ApiError");

/**
 * Joi validation middleware.
 * Usage: validate({ body: schema, query: schema, params: schema })
 */
const validate = (schemas) => (req, _res, next) => {
  const details = [];
  for (const key of ["params", "query", "body"]) {
    const schema = schemas[key];
    if (!schema) continue;
    const { value, error } = schema.validate(req[key], {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });
    if (error) details.push(...error.details.map((d) => d.message));
    else if (key === "query") {
      Object.defineProperty(req, key, {
        configurable: true,
        enumerable: true,
        writable: true,
        value,
      });
    } else {
      req[key] = value;
    }
  }
  if (details.length) {
    return next(ApiError.badRequest("Validation failed", details));
  }
  next();
};

module.exports = validate;
