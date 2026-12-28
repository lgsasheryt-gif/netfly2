const ApiError = require("../utils/ApiError");

/**
 * Joi validation middleware factory.
 * Usage: validate(myJoiSchema)
 * Validates req.body by default; pass "query" or "params" as second arg.
 */
const validate = (schema, source = "body") => (req, res, next) => {
  const { error, value } = schema.validate(req[source], { abortEarly: false, stripUnknown: true });

  if (error) {
    const errors = error.details.map((d) => ({
      field:   d.path.join("."),
      message: d.message.replace(/['"]/g, ""),
    }));
    return next(ApiError.badRequest("Validation failed", errors));
  }

  req[source] = value;   // replace with sanitized value
  next();
};

module.exports = validate;
