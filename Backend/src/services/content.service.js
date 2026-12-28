const ApiError = require("../utils/ApiError");
const Content = require("../models/Content");
const { GENRES, MATURITY_RATINGS } = require("../config/constants");

function assertGenres(genres = []) {
  for (const g of genres) {
    if (!GENRES.includes(g)) {
      throw ApiError.badRequest(`Unknown genre "${g}". Allowed: ${GENRES.join(", ")}`);
    }
  }
}

function assertMaturity(rating) {
  if (rating && !MATURITY_RATINGS.includes(rating)) {
    throw ApiError.badRequest(`Unknown maturity rating "${rating}"`);
  }
}

async function createContent(payload) {
  assertGenres(payload.genres);
  assertMaturity(payload.maturityRating);
  try {
    return await Content.create(payload);
  } catch (err) {
    if (err.code === 11000) throw ApiError.conflict("A title with this slug already exists");
    throw err;
  }
}

/** Normalizes lean docs so every catalog payload exposes a plain "id". */
function toListItem(doc) {
  const { _id, __v, ...rest } = doc;
  return { id: String(_id), ...rest };
}

async function listContents(filters = {}, { page = 1, limit = 20, sort = "-createdAt" } = {}) {
  const query = {};

  if (filters.type) query.type = filters.type;
  if (filters.genre) query.genres = filters.genre;
  if (filters.year) query.releaseYear = Number(filters.year);
  if (filters.minRating) query.ratingAverage = { $gte: Number(filters.minRating) };
  if (filters.maturity) query.maturityRating = filters.maturity;
  if (filters.search) {
    query.$or = [
      { title: new RegExp(escapeRegex(filters.search), "i") },
      { synopsis: new RegExp(escapeRegex(filters.search), "i") },
    ];
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Content.find(query).sort(sort).skip(skip).limit(limit).lean(),
    Content.countDocuments(query),
  ]);

  return {
    items: items.map(toListItem),
    meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function getContent(idOrSlug) {
  const query = /^[a-f\d]{24}$/i.test(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: idOrSlug };
  const content = await Content.findOne(query);
  if (!content) throw ApiError.notFound("Content not found");
  return content;
}

async function updateContent(contentId, patch) {
  assertGenres(patch.genres);
  assertMaturity(patch.maturityRating);
  const content = await Content.findByIdAndUpdate(contentId, patch, {
    new: true,
    returnDocument: "after",
    runValidators: true,
  });
  if (!content) throw ApiError.notFound("Content not found");
  return content;
}

async function deleteContent(contentId) {
  const content = await Content.findByIdAndDelete(contentId);
  if (!content) throw ApiError.notFound("Content not found");
}

async function addSeason(contentId, { seasonNumber, title }) {
  const content = await getContent(contentId);
  if (content.type !== "series") {
    throw ApiError.badRequest("Seasons can only be added to series");
  }
  if (content.seasons.some((s) => s.seasonNumber === seasonNumber)) {
    throw ApiError.conflict(`Season ${seasonNumber} already exists`);
  }
  content.seasons.push({ seasonNumber, title: title || `Season ${seasonNumber}`, episodes: [] });
  await content.save();
  return content;
}

async function addEpisode(contentId, seasonNumber, episode) {
  const content = await getContent(contentId);
  const season = content.seasons.find((s) => s.seasonNumber === Number(seasonNumber));
  if (!season) throw ApiError.notFound("Season not found");

  const duplicate = season.episodes.some(
    (e) => e.episodeNumber === episode.episodeNumber
  );
  if (duplicate) throw ApiError.conflict("Episode number already exists in this season");

  season.episodes.push(episode);
  await content.save();
  return content;
}

async function trending(limit = 10) {
  const items = await Content.find().sort("-viewsCount -ratingAverage").limit(limit).lean();
  return items.map(toListItem);
}

async function featured(limit = 5) {
  const flagged = await Content.find({ isFeatured: true })
    .sort("-releaseYear")
    .limit(limit)
    .lean();
  if (flagged.length) return flagged.map(toListItem);
  const fallback = await Content.find().sort("-ratingAverage").limit(limit).lean();
  return fallback.map(toListItem);
}

module.exports = {
  createContent,
  listContents,
  getContent,
  updateContent,
  deleteContent,
  addSeason,
  addEpisode,
  trending,
  featured,
};
