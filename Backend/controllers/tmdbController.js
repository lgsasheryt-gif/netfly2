const https = require("https");
const { tmdbUrl } = require("../config/tmdb");
const ApiResponse = require("../src/utils/ApiResponse");

const sendTMDBResponse = (res, status, body) => {
  if (status !== 200) {
    return res.status(status).json({
      success: false,
      message: body.status_message || "TMDB error",
      data: null,
    });
  }
  return ApiResponse.success(res, { data: body, message: "TMDB data loaded" });
};

// Simple HTTPS GET helper (no extra dependency needed)
const fetchTMDB = (url) =>
  new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          reject(new Error("Invalid JSON from TMDB"));
        }
      });
    }).on("error", reject);
  });

// Generic proxy helper
const tmdbProxy = (path, extraParams = {}) =>
  async (req, res, next) => {
    try {
      const params = { ...extraParams };

      // Forward useful query params from client
      if (req.query.page)  params.page  = req.query.page;
      if (req.query.query) params.query = req.query.query;

      const url = tmdbUrl(path, params);
      const { status, body } = await fetchTMDB(url);
      sendTMDBResponse(res, status, body);
    } catch (err) {
      next(err);
    }
  };

// ── Movies ───────────────────────────────────────────────────────────────────
exports.getTrending     = tmdbProxy("/trending/all/week");
exports.getPopularMovies = tmdbProxy("/movie/popular");
exports.getTopRated     = tmdbProxy("/movie/top_rated");
exports.getNowPlaying   = tmdbProxy("/movie/now_playing");
exports.getUpcoming     = tmdbProxy("/movie/upcoming");

// ── TV Shows ─────────────────────────────────────────────────────────────────
exports.getPopularTV    = tmdbProxy("/tv/popular");
exports.getTopRatedTV   = tmdbProxy("/tv/top_rated");
exports.getOnAirTV      = tmdbProxy("/tv/on_the_air");

// ── Detail pages ─────────────────────────────────────────────────────────────
exports.getMovieDetail = async (req, res, next) => {
  try {
    const url = tmdbUrl(`/movie/${req.params.id}`, { append_to_response: "videos,credits,similar" });
    const { status, body } = await fetchTMDB(url);
    sendTMDBResponse(res, status, body);
  } catch (err) { next(err); }
};

exports.getTVDetail = async (req, res, next) => {
  try {
    const url = tmdbUrl(`/tv/${req.params.id}`, { append_to_response: "videos,credits,similar" });
    const { status, body } = await fetchTMDB(url);
    sendTMDBResponse(res, status, body);
  } catch (err) { next(err); }
};

// ── Search ───────────────────────────────────────────────────────────────────
exports.searchMulti = async (req, res, next) => {
  try {
    if (!req.query.query) {
      return res.status(400).json({
        success: false,
        message: "query param is required",
        data: null,
      });
    }
    const url = tmdbUrl("/search/multi", { query: req.query.query, page: req.query.page || 1 });
    const { status, body } = await fetchTMDB(url);
    sendTMDBResponse(res, status, body);
  } catch (err) { next(err); }
};

// ── Genres ───────────────────────────────────────────────────────────────────
exports.getMovieGenres = tmdbProxy("/genre/movie/list");
exports.getTVGenres    = tmdbProxy("/genre/tv/list");
