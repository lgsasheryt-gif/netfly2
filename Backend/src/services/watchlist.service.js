const ApiError = require("../utils/ApiError");
const Watchlist = require("../models/Watchlist");
const Content = require("../models/Content");

async function addItem(profile, contentId) {
  const content = await Content.findById(contentId);
  if (!content) throw ApiError.notFound("Content not found");

  const existing = await Watchlist.findOne({
    profile: profile.id,
    content: contentId,
  });
  if (existing) return { item: existing, alreadyInList: true };

  const item = await Watchlist.create({
    user: profile.user,
    profile: profile.id,
    content: contentId,
  });
  return { item, alreadyInList: false };
}

async function removeItem(profile, contentId) {
  const deleted = await Watchlist.findOneAndDelete({
    profile: profile.id,
    content: contentId,
  });
  if (!deleted) throw ApiError.notFound("Title not found in your list");
}

async function listItems(profile) {
  return Watchlist.find({ profile: profile.id })
    .populate("content", "title slug type genres posterUrl releaseYear maturityRating")
    .sort({ createdAt: -1 })
    .lean();
}

module.exports = { addItem, removeItem, listItems };
