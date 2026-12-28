const fs = require("fs");
const path = require("path");
const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const streamService = require("../services/stream.service");
const env = require("../config/env");

function parseByteRange(range, fileSize) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!match || fileSize === 0 || (!match[1] && !match[2])) return null;

  let start;
  let end;

  if (!match[1]) {
    const suffixLength = Number(match[2]);
    if (!Number.isSafeInteger(suffixLength) || suffixLength <= 0) return null;
    start = Math.max(fileSize - suffixLength, 0);
    end = fileSize - 1;
  } else {
    start = Number(match[1]);
    end = match[2] ? Number(match[2]) : fileSize - 1;
    if (
      !Number.isSafeInteger(start) ||
      !Number.isSafeInteger(end) ||
      start >= fileSize ||
      start > end
    ) {
      return null;
    }
    end = Math.min(end, fileSize - 1);
  }

  return { start, end };
}

/**
 * Step 1 for players: fetch stream metadata + signed playback URL.
 * Requires an active Standard/Premium subscription.
 */
const getStreamInfo = asyncHandler(async (req, res) => {
  const grant = await streamService.issuePlaybackGrant(
    req.params.contentId,
    req.profile,
    req.query
  );
  ApiResponse.success(res, { data: grant });
});

/**
 * Step 2 for players: consume the signed URL.
 * - If the content has a localFile and STREAM_LOCAL_DIR is configured, the
 *   file is served inline with full HTTP Range support (chunked seeking).
 * - Otherwise the client is redirected (302) to the remote CDN URL.
 */
const play = asyncHandler(async (req, res) => {
  const { decoded, media } = await streamService.verifyGrant(req.query.token);

  if (!media.localFile || !env.STREAM_LOCAL_DIR) {
    if (!media.videoUrl) {
      return res
        .status(404)
        .json({ success: false, message: "No media source configured for this title" });
    }
    return res.redirect(media.videoUrl);
  }

  const filePath = path.join(env.STREAM_LOCAL_DIR, path.basename(media.localFile));
  if (!fs.existsSync(filePath)) {
    return res
      .status(404)
      .json({ success: false, message: "Local media file missing" });
  }

  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const range = req.headers.range;

  if (range) {
    const byteRange = parseByteRange(range, fileSize);
    if (!byteRange) {
      res.set("Content-Range", `bytes */${fileSize}`);
      return res.status(416).end();
    }
    const { start, end } = byteRange;
    const chunkSize = end - start + 1;

    res.writeHead(206, {
      "Content-Range": `bytes ${start}-${end}/${fileSize}`,
      "Accept-Ranges": "bytes",
      "Content-Length": chunkSize,
      "Content-Type": media.videoType === "hls" ? "application/vnd.apple.mpegurl" : "video/mp4",
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
  } else {
    res.writeHead(200, {
      "Content-Length": fileSize,
      "Accept-Ranges": "bytes",
      "Content-Type": media.videoType === "hls" ? "application/vnd.apple.mpegurl" : "video/mp4",
    });
    fs.createReadStream(filePath).pipe(res);
  }
});

module.exports = { getStreamInfo, play, parseByteRange };
