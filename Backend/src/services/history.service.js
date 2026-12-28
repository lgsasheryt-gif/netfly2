const ApiError = require("../utils/ApiError");
const WatchHistory = require("../models/WatchHistory");
const Content = require("../models/Content");

function episodeKeyFor({ season, episode }) {
  return season && episode ? `s${season}e${episode}` : "movie";
}

async function saveProgress(profile, contentId, { season, episode, resumeAt, durationSeconds }) {
  const content = await Content.findById(contentId);
  if (!content) throw ApiError.notFound("Content not found");

  const key = episodeKeyFor({ season, episode });
  if (content.type === "series" && key === "movie") {
    throw ApiError.badRequest("Series playback requires season and episode numbers");
  }

  const duration =
    durationSeconds !== undefined
      ? durationSeconds
      : key === "movie"
        ? content.durationSeconds || 0
        : (() => {
            const s = content.seasons.find((x) => x.seasonNumber === Number(season));
            const e = s && s.episodes.find((x) => x.episodeNumber === Number(episode));
            return (e && e.durationSeconds) || 0;
          })();

  const doc = await WatchHistory.findOneAndUpdate(
    { profile: profile.id, content: contentId, episodeKey: key },
    {
      user: profile.user,
      resumeAt: Math.max(0, Number(resumeAt) || 0),
      durationSeconds: duration,
      completed: false,
      lastWatchedAt: new Date(),
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );
  return doc;
}

async function markCompleted(profile, contentId, { season, episode }) {
  const key = episodeKeyFor({ season, episode });
  const doc = await WatchHistory.findOneAndUpdate(
    { profile: profile.id, content: contentId, episodeKey: key },
    { completed: true, resumeAt: 0, lastWatchedAt: new Date() },
    { returnDocument: "after" }
  );
  if (!doc) throw ApiError.notFound("No watch history entry found for this title");
  return doc;
}

/** "Continue Watching" row: unfinished items, most recent first. */
async function continueWatching(profile) {
  return WatchHistory.find({ profile: profile.id, completed: false })
    .populate("content", "title slug type posterUrl backdropUrl maturityRating genres")
    .sort({ lastWatchedAt: -1 })
    .lean();
}

async function listHistory(profile) {
  return WatchHistory.find({ profile: profile.id })
    .populate("content", "title slug type posterUrl")
    .sort({ lastWatchedAt: -1 })
    .lean();
}

module.exports = { saveProgress, markCompleted, continueWatching, listHistory };
