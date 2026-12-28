import { useEffect, useState } from "react";
import { ArrowRight, Search, Sparkles, TrendingUp } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { ContentCard } from "../components/ContentCard";
import { useAuth } from "../context/authContext";
import { request } from "../lib/api";
import type { Content } from "../lib/types";

interface TmdbMovie {
  id: number;
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  vote_average?: number;
  media_type?: string;
}

interface TmdbPage {
  results: TmdbMovie[];
}

function mapTmdbMovie(movie: TmdbMovie): Content | null {
  const title = movie.title || movie.name;
  if (!title || !Number.isInteger(movie.id) || (movie.media_type && movie.media_type !== "movie")) {
    return null;
  }
  const year = Number(movie.release_date?.slice(0, 4));
  const posterUrl = movie.poster_path?.startsWith("/")
    ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
    : undefined;
  const backdropUrl = movie.backdrop_path?.startsWith("/")
    ? `https://image.tmdb.org/t/p/w1280${movie.backdrop_path}`
    : undefined;
  if (!posterUrl && !backdropUrl) return null;
  return {
    id: `tmdb-${movie.id}`,
    tmdbId: movie.id,
    title,
    type: "movie",
    synopsis: movie.overview,
    releaseYear: Number.isInteger(year) && year > 0 ? year : undefined,
    ratingAverage: movie.vote_average,
    posterUrl,
    backdropUrl,
  };
}

function mapTmdbMovies(page: TmdbPage): Content[] {
  return page.results
    .map(mapTmdbMovie)
    .filter((movie): movie is Content => movie !== null);
}

function hasArtwork(content: Content): boolean {
  return Boolean(content.posterUrl?.trim() || content.backdropUrl?.trim());
}

function ContentRow({
  title,
  items,
  icon,
  onImageError,
}: {
  title: string;
  items: Content[];
  icon?: "sparkle" | "trend";
  onImageError?: (content: Content) => void;
}) {
  if (!items.length) return null;
  return (
    <section className="content-section">
      <div className="section-heading">
        <div>
          {icon === "sparkle" ? <Sparkles size={17} /> : null}
          {icon === "trend" ? <TrendingUp size={17} /> : null}
          <h2>{title}</h2>
        </div>
        <span>{items.length} titles</span>
      </div>
      <div className="content-row">
        {items.map((content) => (
          <ContentCard content={content} key={content.id} onImageError={onImageError} />
        ))}
      </div>
    </section>
  );
}

function CatalogSearch({ initialValue, onSearch }: { initialValue: string; onSearch: (value: string) => void }) {
  const [value, setValue] = useState(initialValue);

  return (
    <form
      className="catalog-search"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(value.trim());
      }}
    >
      <Search size={18} />
      <input
        aria-label="Search catalog"
        onChange={(event) => setValue(event.target.value)}
        placeholder="Titles, genres, moods..."
        value={value}
      />
      <button aria-label="Submit search" type="submit"><ArrowRight size={18} /></button>
    </form>
  );
}

function EmptyCatalog({ filtered, artworkFiltered }: { filtered: boolean; artworkFiltered: boolean }) {
  return (
    <div className="empty-state">
      <div className="empty-state__icon"><Search size={23} /></div>
      <h2>
        {filtered
          ? artworkFiltered ? "No results with artwork." : "No matches, yet."
          : artworkFiltered ? "No titles with artwork." : "Your catalog is getting ready."}
      </h2>
      <p>
        {filtered
          ? artworkFiltered
            ? "Matching titles without a working poster or backdrop are hidden."
            : "Try a different title or remove some filters."
          : artworkFiltered
            ? "Titles without a working poster or backdrop are hidden. Add artwork in the content studio."
            : "Add a few titles in the content studio, or run the backend seed script to load the demo catalog."}
      </p>
      {!filtered && !artworkFiltered ? <code>cd Backend && npm run seed</code> : null}
    </div>
  );
}

export default function BrowsePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const type = searchParams.get("type") || "";
  const search = searchParams.get("search") || "";
  const [catalog, setCatalog] = useState<Content[]>([]);
  const [featured, setFeatured] = useState<Content[]>([]);
  const [trending, setTrending] = useState<Content[]>([]);
  const [tmdbPopular, setTmdbPopular] = useState<Content[]>([]);
  const [tmdbTopRated, setTmdbTopRated] = useState<Content[]>([]);
  const [unavailableArtworkIds, setUnavailableArtworkIds] = useState<Set<string>>(() => new Set());
  const [tmdbLoadedKey, setTmdbLoadedKey] = useState("");
  const [loadedKey, setLoadedKey] = useState("");
  const [loadError, setLoadError] = useState<{ key: string; message: string } | null>(null);
  const [tmdbLoadError, setTmdbLoadError] = useState<{ key: string; message: string } | null>(null);
  const [reloadVersion, setReloadVersion] = useState(0);
  const requestKey = `${user?.id || "public"}\u0000${type}\u0000${search}\u0000${reloadVersion}`;
  const loading = Boolean(user) && loadedKey !== requestKey;
  const error = user && loadError?.key === requestKey ? loadError.message : "";
  const tmdbLoading = type !== "series" && tmdbLoadedKey !== requestKey;
  const tmdbError = tmdbLoadError?.key === requestKey ? tmdbLoadError.message : "";
  const isArtworkAvailable = (content: Content) =>
    hasArtwork(content) && !unavailableArtworkIds.has(content.id);
  const visibleCatalog = user ? catalog.filter(isArtworkAvailable) : [];
  const visibleFeatured = user && !type && !search ? featured.filter(isArtworkAvailable) : [];
  const visibleTrending = user && !type && !search ? trending.filter(isArtworkAvailable) : [];
  const visibleTmdbPopular = tmdbPopular.filter(isArtworkAvailable);
  const visibleTmdbTopRated = tmdbTopRated.filter(isArtworkAvailable);

  function markArtworkUnavailable(content: Content) {
    setUnavailableArtworkIds((unavailable) => {
      if (unavailable.has(content.id)) return unavailable;
      const next = new Set(unavailable);
      next.add(content.id);
      return next;
    });
  }

  useEffect(() => {
    if (!user) return;
    let active = true;
    const query = new URLSearchParams({ page: "1", limit: "50" });
    if (type) query.set("type", type);
    if (search) query.set("search", search);

    Promise.all([
      request<Content[]>(`/content?${query.toString()}`),
      request<Content[]>("/content/featured"),
      request<Content[]>("/content/trending"),
    ])
      .then(([catalogResponse, featuredResponse, trendingResponse]) => {
        if (!active) return;
        setCatalog(catalogResponse.data);
        setFeatured(featuredResponse.data);
        setTrending(trendingResponse.data);
      })
      .catch((cause: unknown) => {
        if (active) {
          setLoadError({
            key: requestKey,
            message: cause instanceof Error ? cause.message : "Could not load the catalog.",
          });
        }
      })
      .finally(() => {
        if (active) setLoadedKey(requestKey);
      });
    return () => {
      active = false;
    };
  }, [requestKey, reloadVersion, search, type, user]);

  useEffect(() => {
    let active = true;
    if (type === "series") return;

    const popularPath = search
      ? `/tmdb/search?${new URLSearchParams({ query: search, page: "1" }).toString()}`
      : "/tmdb/movies/popular?page=1";
    const topRatedRequest =
      !search && !type
        ? request<TmdbPage>("/tmdb/movies/top-rated?page=1")
        : Promise.resolve(null);

    Promise.all([request<TmdbPage>(popularPath), topRatedRequest])
      .then(([popularResponse, topRatedResponse]) => {
        if (!active) return;
        setTmdbPopular(mapTmdbMovies(popularResponse.data));
        setTmdbTopRated(topRatedResponse ? mapTmdbMovies(topRatedResponse.data) : []);
      })
      .catch((cause: unknown) => {
        if (active) {
          setTmdbLoadError({
            key: requestKey,
            message: cause instanceof Error ? cause.message : "Could not load movies from TMDB.",
          });
        }
      })
      .finally(() => {
        if (active) setTmdbLoadedKey(requestKey);
      });

    return () => {
      active = false;
    };
  }, [requestKey, search, type]);

  const hero = user ? visibleFeatured[0] || visibleCatalog[0] || null : null;
  const filters = user
    ? [["", "Everything"], ["movie", "Movies"], ["series", "Series"]]
    : [["movie", "Movies"]];

  function submitSearch(value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set("search", value);
    else next.delete("search");
    setSearchParams(next);
  }

  function selectType(nextType: string) {
    const next = new URLSearchParams(searchParams);
    if (nextType) next.set("type", nextType);
    else next.delete("type");
    setSearchParams(next);
  }

  const heroImage = hero?.backdropUrl || hero?.posterUrl;

  return (
    <div className="browse-page">
      {!loading && hero && !type && !search ? (
        <section className={`featured-hero${heroImage ? " featured-hero--image" : ""}`}>
          {heroImage ? (
            <img
              alt=""
              className="featured-hero__backdrop"
              onError={() => markArtworkUnavailable(hero)}
              src={heroImage}
            />
          ) : null}
          <div className="featured-hero__grain" />
          <div className="featured-hero__copy">
            <div className="eyebrow"><span className="brand-mark">N</span> NETFLY ORIGINAL</div>
            <h1>{hero.title}</h1>
            <div className="featured-hero__meta">
              {hero.releaseYear ? <span>{hero.releaseYear}</span> : null}
              {hero.maturityRating ? <span className="rating-pill">{hero.maturityRating}</span> : null}
              {hero.ratingAverage ? <span className="hero-score">★ {hero.ratingAverage.toFixed(1)}</span> : null}
              <span>{hero.type === "series" ? "Series" : "Feature film"}</span>
            </div>
            <p>{hero.synopsis || "A story worth making time for. Discover it now on NETFLY."}</p>
            <div className="featured-hero__actions">
              <Link className="button button--primary" to={`/title/${encodeURIComponent(hero.slug || hero.id)}`}>
                Discover title <ArrowRight size={17} />
              </Link>
              <Link className="button button--glass" to={`/title/${encodeURIComponent(hero.slug || hero.id)}`}>
                More details
              </Link>
            </div>
          </div>
          <div className="featured-hero__index">
            <span>01</span><i /><span>{String(Math.max(featured.length, 1)).padStart(2, "0")}</span>
          </div>
        </section>
      ) : null}

      <div className="browse-toolbar">
        <div className="browse-title">
          <span className="eyebrow">THE NETFLY COLLECTION</span>
          <h1>{search ? `Results for “${search}”` : type ? `${type === "movie" ? "Films" : "Series"} to get lost in` : "Find your next favorite"}</h1>
        </div>
        <CatalogSearch initialValue={search} key={search} onSearch={submitSearch} />
      </div>

      <div className="filter-tabs" aria-label="Catalog filters">
        {filters.map(([value, label]) => (
          <button
            aria-pressed={type === value || (!user && !type && value === "movie")}
            className={type === value || (!user && !type && value === "movie") ? "filter-tab filter-tab--active" : "filter-tab"}
            key={value || "all"}
            onClick={() => selectType(value)}
            type="button"
          >
            {label}
          </button>
        ))}
        {user ? <Link className="quiet-link" to="/plans">Explore membership <ArrowRight size={14} /></Link> : null}
      </div>

      {user && error ? (
        <div className="page-error" role="alert">
          <strong>We couldn’t load your catalog.</strong>
          <span>{error}</span>
          <button className="button button--subtle button--small" onClick={() => setReloadVersion((version) => version + 1)} type="button">Try again</button>
        </div>
      ) : null}

      {user ? loading ? (
          <div className="loading-panel"><span className="spinner" /> Finding your next watch…</div>
        ) : !visibleCatalog.length ? (
          <EmptyCatalog filtered={Boolean(type || search)} artworkFiltered={catalog.length > 0} />
        ) : (
          <div className="catalog-content">
            <ContentRow title="Featured for you" icon="sparkle" items={visibleFeatured} onImageError={markArtworkUnavailable} />
            <ContentRow title="Trending now" icon="trend" items={visibleTrending} onImageError={markArtworkUnavailable} />
            <ContentRow title={search ? "Search results" : "Explore the collection"} items={visibleCatalog} onImageError={markArtworkUnavailable} />
          </div>
        ) : null}
      {!user && type === "series" ? (
        <div className="empty-state">
          <h2>Sign in to browse series.</h2>
          <Link className="button button--primary" to="/login">Sign in</Link>
        </div>
      ) : null}

      {type !== "series" && tmdbError ? (
        <div className="page-error" role="alert">
          <strong>We couldn’t load movies from TMDB.</strong>
          <span>{tmdbError}</span>
          <button className="button button--subtle button--small" onClick={() => setReloadVersion((version) => version + 1)} type="button">Try again</button>
        </div>
      ) : null}
      {type !== "series" && tmdbLoading ? (
        <div className="loading-panel"><span className="spinner" /> Loading movies from TMDB…</div>
      ) : type !== "series" ? (
        <div className="catalog-content">
          <ContentRow
            title={search ? "Movie search results" : "Popular movies"}
            icon="trend"
            items={visibleTmdbPopular}
            onImageError={markArtworkUnavailable}
          />
          <ContentRow
            title="Top rated movies"
            icon="sparkle"
            items={visibleTmdbTopRated}
            onImageError={markArtworkUnavailable}
          />
        </div>
      ) : null}
      {type !== "series" && !tmdbLoading && !tmdbError && (visibleTmdbPopular.length || visibleTmdbTopRated.length) ? (
        <p className="tmdb-attribution">
          This product uses the TMDB API but is not endorsed or certified by TMDB.
        </p>
      ) : null}
    </div>
  );
}
