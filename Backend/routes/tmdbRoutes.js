const express = require("express");
const {
  getTrending,
  getPopularMovies,
  getTopRated,
  getNowPlaying,
  getUpcoming,
  getPopularTV,
  getTopRatedTV,
  getOnAirTV,
  getMovieDetail,
  getTVDetail,
  searchMulti,
  getMovieGenres,
  getTVGenres,
} = require("../controllers/tmdbController");

const router = express.Router();

// ── Trending ──────────────────────────────────────────────────────────────────
router.get("/trending",          getTrending);

// ── Movies ────────────────────────────────────────────────────────────────────
router.get("/movies/popular",    getPopularMovies);
router.get("/movies/top-rated",  getTopRated);
router.get("/movies/now-playing",getNowPlaying);
router.get("/movies/upcoming",   getUpcoming);
router.get("/movies/:id",        getMovieDetail);

// ── TV Shows ──────────────────────────────────────────────────────────────────
router.get("/tv/popular",        getPopularTV);
router.get("/tv/top-rated",      getTopRatedTV);
router.get("/tv/on-air",         getOnAirTV);
router.get("/tv/:id",            getTVDetail);

// ── Search ────────────────────────────────────────────────────────────────────
router.get("/search",            searchMulti);

// ── Genres ────────────────────────────────────────────────────────────────────
router.get("/genres/movies",     getMovieGenres);
router.get("/genres/tv",         getTVGenres);

module.exports = router;
