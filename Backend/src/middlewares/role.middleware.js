const ApiError = require("../utils/ApiError");

/** Usage: router.post("/contents", authenticate, requireRole("admin"), ...) */
const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(ApiError.forbidden("Insufficient permissions"));
  }
  next();
};

module.exports = { requireRole };
