const ApiError = require("../utils/ApiError");
const logger = require("../config/logger");

function notFound(req, res, next) {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
}

// Centralized error handler: converts anything thrown into one JSON shape.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";
  let castDetails;

  // Mongoose bad ObjectId
  if (err.name === "CastError") {
    statusCode = 404;
    message = "Resource not found";
    castDetails = { path: err.path, value: String(err.value).slice(0, 64), reason: err.reason && String(err.reason.message) };
  }
  // Mongoose schema validation
  if (err.name === "ValidationError" && err.errors) {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(", ");
  }
  // Duplicate unique key
  if (err.code === 11000) {
    statusCode = 409;
    message = `Duplicate value for ${Object.keys(err.keyValue || {}).join(", ")}`;
  }

  if (statusCode >= 500) {
    logger.error("Unhandled error", {
      path: req.originalUrl,
      method: req.method,
      error: err.stack || String(err),
    });
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(castDetails ? { details: [castDetails] } : err.details ? { details: err.details } : {}),
    ...(process.env.NODE_ENV === "development" && statusCode >= 500
      ? { stack: err.stack }
      : {}),
  });
}

module.exports = { notFound, errorHandler };
