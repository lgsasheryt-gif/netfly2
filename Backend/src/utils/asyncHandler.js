/**
 * Wraps an async route handler so rejections reach the centralized error
 * middleware. Express 5 also forwards rejections, this keeps Express 4 safe.
 */
module.exports = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
