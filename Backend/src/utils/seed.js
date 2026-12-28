/**
 * Idempotent demo seed: one admin account plus a few catalog titles.
 * Run with: npm run seed
 */
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const env = require("../config/env");
const logger = require("../config/logger");
const User = require("../models/User");
const Profile = require("../models/Profile");
const Subscription = require("../models/Subscription");
const Content = require("../models/Content");

const DEMO_MP4 =
  "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4";

async function seedAdmin() {
  const passwordHash = await bcrypt.hash(env.SEED_ADMIN_PASSWORD, 10);
  const user = await User.findOneAndUpdate(
    { email: env.SEED_ADMIN_EMAIL },
    { name: "NETFLY Admin", role: "admin", passwordHash },
    { upsert: true, setDefaultsOnInsert: true }
  );
  await Profile.findOneAndUpdate(
    { user: user.id, name: "Admin" },
    { user: user.id, name: "Admin", maturityRating: "18+" },
    { upsert: true, setDefaultsOnInsert: true }
  );
  await Subscription.findOneAndUpdate(
    { user: user.id },
    { user: user.id, plan: "premium", status: "active" },
    { upsert: true, setDefaultsOnInsert: true }
  );
  logger.info("Admin ready", { email: env.SEED_ADMIN_EMAIL });
  return user;
}

async function seedContent() {
  const slugify = (title, year) =>
    `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}-${year}`;

  // Repair any legacy rows inserted without a slug (unique index stores null).
  for (const doc of await Content.find({
    $or: [{ slug: null }, { slug: { $exists: false } }],
  })) {
    doc.slug = slugify(doc.title || "untitled", doc.releaseYear || "na");
    await doc.save();
  }

  const titles = [
    {
      type: "movie",
      title: "Big Buck Bunny",
      synopsis: "A gentle giant bunny takes on three rodent bullies.",
      genres: ["animation", "comedy"],
      releaseYear: 2008,
      maturityRating: "ALL",
      ratingAverage: 8.1,
      isTrending: true,
      isFeatured: true,
      videoUrl: DEMO_MP4,
      videoType: "mp4",
      durationSeconds: 596,
    },
    {
      type: "movie",
      title: "Cosmic Drift",
      synopsis: "A lone pilot charts a route through a collapsing nebula.",
      genres: ["sci-fi", "drama"],
      releaseYear: 2022,
      maturityRating: "13+",
      ratingAverage: 7.6,
      isTrending: true,
      videoUrl: DEMO_MP4,
      videoType: "mp4",
      durationSeconds: 615,
    },
    {
      type: "series",
      title: "Night Precinct",
      synopsis: "Detectives work the cases nobody else wants after midnight.",
      genres: ["crime", "thriller"],
      releaseYear: 2021,
      maturityRating: "16+",
      ratingAverage: 8.8,
      isFeatured: true,
      seasons: [
        {
          seasonNumber: 1,
          title: "Season 1",
          episodes: [
            {
              episodeNumber: 1,
              title: "First Shift",
              synopsis: "A rookie joins the night precinct.",
              videoUrl: DEMO_MP4,
              videoType: "mp4",
              durationSeconds: 312,
            },
            {
              episodeNumber: 2,
              title: "Cold Call",
              synopsis: "An anonymous tip reopens an old case.",
              videoUrl: DEMO_MP4,
              videoType: "mp4",
              durationSeconds: 305,
            },
          ],
        },
      ],
    },
  ];

  for (const title of titles) {
    const slug = slugify(title.title, title.releaseYear);
    await Content.findOneAndUpdate(
      { title: title.title, releaseYear: title.releaseYear },
      { $setOnInsert: { ...title, slug } },
      { upsert: true, returnDocument: "after" }
    );
  }
  logger.info("Catalog seeded", { titles: titles.length });
}

(async () => {
  try {
    await mongoose.connect(env.MONGO_URI);
    await seedAdmin();
    await seedContent();
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    logger.error("Seed failed", { error: err.message });
    process.exit(1);
  }
})();
