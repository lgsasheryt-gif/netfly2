const mongoose = require("mongoose");
const { MATURITY_RATINGS } = require("../config/constants");

const mediaFields = {
  videoUrl: { type: String, default: "" }, // HLS (.m3u8) or MP4 url
  videoType: { type: String, enum: ["hls", "mp4"], default: "mp4" },
  durationSeconds: { type: Number, min: 0 },
  // Optional file name resolved inside STREAM_LOCAL_DIR for Range streaming.
  localFile: { type: String, default: "" },
};

const episodeSchema = new mongoose.Schema({
  episodeNumber: { type: Number, required: true },
  title: { type: String, required: true },
  synopsis: { type: String, default: "" },
  ...mediaFields,
});

const seasonSchema = new mongoose.Schema({
  seasonNumber: { type: Number, required: true },
  title: { type: String, default: "" },
  episodes: { type: [episodeSchema], default: [] },
});

const contentSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["movie", "series"], required: true },
    title: { type: String, required: true, trim: true },
    slug: { type: String, unique: true, index: true },
    synopsis: { type: String, default: "" },
    genres: { type: [String], default: [] },
    releaseYear: { type: Number, min: 1900, max: 2100 },
    maturityRating: { type: String, enum: MATURITY_RATINGS, default: "13+" },
    ratingAverage: { type: Number, min: 0, max: 10, default: 0 },
    posterUrl: { type: String, default: "" },
    backdropUrl: { type: String, default: "" },
    trailerUrl: { type: String, default: "" },
    // Movies keep media at the top level; series keep it per episode.
    ...mediaFields,
    seasons: { type: [seasonSchema], default: [] },
    isTrending: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    viewsCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

contentSchema.pre("validate", function buildSlug() {
  if (this.isModified("title") || !this.slug) {
    const base = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    this.slug = `${base}-${this.releaseYear || "na"}`;
  }
});

module.exports = mongoose.model("Content", contentSchema);
