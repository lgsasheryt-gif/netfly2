const ApiError = require("../utils/ApiError");

/**
 * Usage: roleGuard("admin")  or  roleGuard("admin", "moderator")
 */
const roleGuard = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(ApiError.forbidden("You do not have permission for this action"));
  }
  next();
};

module.exports = { roleGuard };
