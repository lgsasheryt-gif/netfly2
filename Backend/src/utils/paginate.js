const { DEFAULT_PAGE, DEFAULT_LIMIT } = require("../config/constants");

/**
 * Returns { skip, limit, page } from query params.
 * Also builds the meta object for the response.
 */
const getPagination = (query) => {
  const page  = Math.max(parseInt(query.page)  || DEFAULT_PAGE,  1);
  const limit = Math.min(parseInt(query.limit) || DEFAULT_LIMIT, 100);
  const skip  = (page - 1) * limit;
  return { page, limit, skip };
};

const buildMeta = (total, page, limit) => ({
  total,
  page,
  limit,
  totalPages: Math.ceil(total / limit),
  hasNext: page * limit < total,
  hasPrev: page > 1,
});

module.exports = { getPagination, buildMeta };
