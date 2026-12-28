const ApiError = require("../utils/ApiError");
const env = require("../config/env");
const Content = require("../models/Content");
const { createStreamToken, verifyStreamToken } = require("../utils/streamUrl");

/**
 * Resolves which media object applies for this playback request.
 * Movies use the top-level fields; series episodes use nested fields.
 */
async function resolveMedia(contentId, { season, episode }) {
  const content = await Content.findById(contentId);
  if (!content) throw ApiError.notFound("Content not found");

  if (content.type === "movie") {
    return { content, media: content };
  }

  const s = content.seasons.find((x) => x.seasonNumber === Number(season));
  if (!s) throw ApiError.badRequest("This title is a series: season and episode are required");
  const e = s.episodes.find((x) => x.episodeNumber === Number(episode));
  if (!e) throw ApiError.notFound("Episode not found");

  return { content, media: e };
}

/** Returns playback metadata + a short-lived signed playback URL. */
async function issuePlaybackGrant(contentId, profile, query) {
  const { content, media } = await resolveMedia(contentId, query);

  await Content.updateOne({ _id: content.id }, { $inc: { viewsCount: 1 } });

  const token = createStreamToken({
    contentId: content.id,
    profileId: profile.id,
    season: query.season,
    episode: query.episode,
  });

  return {
    content: {
      id: content.id,
      slug: content.slug,
      title: content.title,
      type: content.type,
      maturityRating: content.maturityRating,
    },
    media: {
      videoType: media.videoType || "mp4",
      durationSeconds: media.durationSeconds || null,
      url: media.videoUrl || null,
    },
    playback: {
      url: `${env.BASE_URL}/api/v1/stream/${content.id}/play?token=${token}${
        query.season ? `&season=${query.season}` : ""
      }${query.episode ? `&episode=${query.episode}` : ""}`,
      expiresInSeconds: env.STREAM_URL_TTL_SECONDS,
    },
  };
}

/** Validates a signed grant; used by the actual /play endpoint. */
async function verifyGrant(token) {
  const decoded = verifyStreamToken(token);
  const { media } = await resolveMedia(decoded.contentId, {
    season: decoded.season,
    episode: decoded.episode,
  });
  return { decoded, media };
}

module.exports = { resolveMedia, issuePlaybackGrant, verifyGrant };
