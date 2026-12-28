import { useEffect, useState } from "react";
import { ArrowLeft, Bookmark, Check, Play, Star } from "lucide-react";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/authContext";
import { useOptionalAppContext } from "../context/AppContext";
import { request } from "../lib/api";
import type { Content } from "../lib/types";

const EMPTY_PROFILE_HEADERS: Record<string, string> = {};

interface TmdbMovieDetail {
  id: number;
  title: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  vote_average?: number;
  genres?: Array<{ id: number; name: string }>;
  videos?: {
    results: Array<{
      key: string;
      site: string;
      type: string;
      official: boolean;
    }>;
  };
}

function mapTmdbDetail(movie: TmdbMovieDetail): Content {
  const trailer = movie.videos?.results.find(
    (video) =>
      video.site === "YouTube" &&
      video.type === "Trailer" &&
      video.official &&
      /^[\w-]{11}$/.test(video.key),
  );
  const year = Number(movie.release_date?.slice(0, 4));
  return {
    id: `tmdb-${movie.id}`,
    tmdbId: movie.id,
    title: movie.title,
    type: "movie",
    synopsis: movie.overview,
    genres: movie.genres?.map((genre) => genre.name),
    releaseYear: Number.isInteger(year) && year > 0 ? year : undefined,
    ratingAverage: movie.vote_average,
    posterUrl: movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : undefined,
    backdropUrl: movie.backdrop_path ? `https://image.tmdb.org/t/p/w1280${movie.backdrop_path}` : undefined,
    trailerUrl: trailer ? `https://www.youtube-nocookie.com/embed/${trailer.key}` : undefined,
  };
}

export default function TitlePage() {
  const { idOrSlug = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const appContext = useOptionalAppContext();
  const profileHeaders = appContext?.profileHeaders ?? EMPTY_PROFILE_HEADERS;
  const isTmdbMovie = /^tmdb-\d+$/.test(idOrSlug);
  const [content, setContent] = useState<Content | null>(null);
  const [saved, setSaved] = useState(false);
  const [seasonNumber, setSeasonNumber] = useState<number | null>(null);
  const [loadedId, setLoadedId] = useState("");
  const [loadError, setLoadError] = useState<{ id: string; message: string } | null>(null);
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);
  const [trailerStartedId, setTrailerStartedId] = useState("");
  const loading = loadedId !== idOrSlug;
  const error = loadError?.id === idOrSlug ? loadError.message : "";

  useEffect(() => {
    if (!user && !isTmdbMovie) return;
    let active = true;
    const titleRequest = isTmdbMovie
      ? request<TmdbMovieDetail>(`/tmdb/movies/${idOrSlug.slice("tmdb-".length)}`).then((response) => ({
          ...response,
          data: mapTmdbDetail(response.data),
        }))
      : request<Content>(`/content/${encodeURIComponent(idOrSlug)}`);

    titleRequest
      .then((response) => {
        if (!active) return;
        setContent(response.data);
        setSeasonNumber(response.data.seasons?.[0]?.seasonNumber ?? null);
      })
      .catch((cause: unknown) => {
        if (active) {
          setLoadError({
            id: idOrSlug,
            message: cause instanceof Error ? cause.message : "Could not load this title.",
          });
        }
      })
      .finally(() => {
        if (active) setLoadedId(idOrSlug);
      });
    return () => {
      active = false;
    };
  }, [idOrSlug, isTmdbMovie, user]);

  useEffect(() => {
    if (!user || !content || content.tmdbId) return;
    let active = true;
    request<Array<{ content: Content | null }>>("/watchlist", { headers: profileHeaders })
      .then((response) => {
        if (active) {
          setSaved(response.data.some((item) => item.content?.id === content.id || item.content?._id === content.id));
        }
      })
      .catch((cause: unknown) => {
        if (active) setActionError(cause instanceof Error ? cause.message : "Could not load your list.");
      });
    return () => {
      active = false;
    };
  }, [content, profileHeaders, user]);

  async function toggleWatchlist() {
    if (!user || !content || content.tmdbId) return;
    setBusy(true);
    setActionError("");
    try {
      await request(`/watchlist/${content.id}`, {
        method: saved ? "DELETE" : "POST",
        headers: profileHeaders,
      });
      setSaved(!saved);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not update your list.");
    } finally {
      setBusy(false);
    }
  }

  function play(season?: number, episode?: number) {
    if (!content) return;
    const query = new URLSearchParams();
    if (season) query.set("season", String(season));
    if (episode) query.set("episode", String(episode));
    navigate(`/watch/${content.id}${query.size ? `?${query.toString()}` : ""}`);
  }

  if (!user && !isTmdbMovie) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  if (loading) return <div className="loading-panel page-container"><span className="spinner" /> Opening title…</div>;
  if (error || !content) {
    return (
      <section className="page-container">
        <div className="page-error" role="alert">{error || "Title not found."}</div>
        <Link className="quiet-link" to="/browse"><ArrowLeft size={16} /> Back to browse</Link>
      </section>
    );
  }

  const art = content.backdropUrl || content.posterUrl;
  const selectedSeason = content.seasons?.find((season) => season.seasonNumber === seasonNumber);

  return (
    <article className="title-page">
      <div className="title-backdrop" style={art ? { backgroundImage: `linear-gradient(90deg,#0b0c10 0%,rgba(11,12,16,.9) 34%,rgba(11,12,16,.35) 100%),linear-gradient(0deg,#0b0c10,transparent 80%),url("${art}")` } : undefined} />
      <div className="title-page__content">
        <Link className="quiet-link" to="/browse"><ArrowLeft size={16} /> Back to browse</Link>
        <span className="eyebrow"><span className="brand-mark">N</span> {content.tmdbId ? "TMDB MOVIE" : "NETFLY PICK"}</span>
        <h1>{content.title}</h1>
        <div className="title-meta">
          <span>{content.releaseYear || "New"}</span>
          <span className="rating-pill">{content.tmdbId ? "TMDB" : content.maturityRating || "ALL"}</span>
          <span>{content.type === "series" ? "Series" : "Film"}</span>
          {content.ratingAverage ? <span className="hero-score"><Star size={14} fill="currentColor" /> {content.ratingAverage.toFixed(1)}</span> : null}
        </div>
        <p className="title-synopsis">{content.synopsis || "Discover a story made for your next night in."}</p>
        <div className="title-genres">
          {content.genres?.map((genre) => <span key={genre}>{genre}</span>)}
        </div>
        <div className="featured-hero__actions">
          {content.tmdbId ? (
            <span className="title-source-note">Full movie playback needs a licensed video source.</span>
          ) : content.type === "movie" ? (
            <button className="button button--primary" onClick={() => play()} type="button">
              <Play size={17} fill="currentColor" /> Play now
            </button>
          ) : content.seasons?.length ? (
            <button className="button button--primary" onClick={() => play(selectedSeason?.seasonNumber, selectedSeason?.episodes[0]?.episodeNumber)} type="button">
              <Play size={17} fill="currentColor" /> Start watching
            </button>
          ) : (
            <button className="button button--primary" disabled type="button">Episodes coming soon</button>
          )}
          {!content.tmdbId ? (
            <button className={`button button--glass${saved ? " button--saved" : ""}`} disabled={busy} onClick={toggleWatchlist} type="button">
              {saved ? <Check size={17} /> : <Bookmark size={17} />}
              {saved ? "In your list" : "Add to my list"}
            </button>
          ) : null}
        </div>
        {content.tmdbId && content.trailerUrl ? (
          <section className="tmdb-trailer">
            <span className="eyebrow">OFFICIAL TRAILER</span>
            {trailerStartedId === idOrSlug ? (
              <iframe
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                src={`${content.trailerUrl}?autoplay=1&playsinline=1&rel=0`}
                title={`${content.title} official trailer`}
              />
            ) : (
              <button
                aria-label={`Play ${content.title} trailer`}
                className="tmdb-trailer__preview"
                onClick={() => setTrailerStartedId(idOrSlug)}
                style={art ? { backgroundImage: `linear-gradient(rgba(0,0,0,.32),rgba(0,0,0,.62)),url("${art}")` } : undefined}
                type="button"
              >
                <span className="tmdb-trailer__play"><Play size={24} fill="currentColor" /></span>
                <span>Play official trailer</span>
              </button>
            )}
          </section>
        ) : null}
        {actionError ? <p className="inline-error title-page__error">{actionError} Check your profile PIN in the profile menu.</p> : null}
        {content.type === "series" && content.seasons?.length ? (
          <section className="episode-section">
            <div className="episode-section__heading">
              <div><span className="eyebrow">THE SERIES</span><h2>Episodes</h2></div>
              <select
                aria-label="Select season"
                onChange={(event) => setSeasonNumber(Number(event.target.value))}
                value={seasonNumber ?? ""}
              >
                {content.seasons.map((season) => (
                  <option key={season.seasonNumber} value={season.seasonNumber}>{season.title || `Season ${season.seasonNumber}`}</option>
                ))}
              </select>
            </div>
            <div className="episode-list">
              {selectedSeason?.episodes.map((episode) => (
                <button
                  className="episode-row"
                  key={episode.id || episode.episodeNumber}
                  onClick={() => play(selectedSeason.seasonNumber, episode.episodeNumber)}
                  type="button"
                >
                  <span className="episode-row__number">{String(episode.episodeNumber).padStart(2, "0")}</span>
                  <span className="episode-row__play"><Play size={15} fill="currentColor" /></span>
                  <span className="episode-row__copy">
                    <strong>{episode.title}</strong>
                    <span>{episode.synopsis || "The next chapter is ready."}</span>
                  </span>
                  <span className="episode-row__duration">{episode.durationSeconds ? `${Math.round(episode.durationSeconds / 60)} min` : "Play"}</span>
                </button>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </article>
  );
}
