const mongoose = require("mongoose");

/**
 * One row per (profile, content, episodeKey). episodeKey is "movie" for movies
 * and "s{n}e{n}" for episodes, which keeps the unique index simple.
 */
const watchHistorySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    profile: { type: mongoose.Schema.Types.ObjectId, ref: "Profile", required: true, index: true },
    content: { type: mongoose.Schema.Types.ObjectId, ref: "Content", required: true },
    episodeKey: { type: String, required: true },
    resumeAt: { type: Number, default: 0 }, // playback position in seconds
    durationSeconds: { type: Number, default: 0 },
    completed: { type: Boolean, default: false },
    lastWatchedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

watchHistorySchema.index(
  { profile: 1, content: 1, episodeKey: 1 },
  { unique: true }
);
watchHistorySchema.index({ profile: 1, lastWatchedAt: -1 });

module.exports = mongoose.model("WatchHistory", watchHistorySchema);
