import { useEffect, useState } from "react";
import { ArrowRight, Clock3, ListVideo } from "lucide-react";
import { Link } from "react-router-dom";
import { ContentCard } from "../components/ContentCard";
import { useAppContext } from "../context/AppContext";
import { request } from "../lib/api";
import { ensureContentId, type Content, type HistoryEntry } from "../lib/types";

type WatchlistItem = { content: Content | null };

export default function LibraryPage({ mode }: { mode: "watchlist" | "history" }) {
  const { profileHeaders, activeProfile } = useAppContext();
  const [items, setItems] = useState<Content[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const isHistory = mode === "history";
  const requestKey = `${mode}|${profileHeaders["X-Profile-Id"] || ""}|${profileHeaders["X-Profile-Pin"] || ""}`;
  const [loadedKey, setLoadedKey] = useState("");
  const [loadError, setLoadError] = useState<{ key: string; message: string } | null>(null);
  const loading = loadedKey !== requestKey;
  const error = loadError?.key === requestKey ? loadError.message : "";

  useEffect(() => {
    let active = true;
    const endpoint = isHistory ? "/history/continue" : "/watchlist";
    const result = isHistory
      ? request<HistoryEntry[]>(endpoint, { headers: profileHeaders }).then((response) => {
          if (!active) return;
          setHistory(response.data);
          setItems(response.data.flatMap((entry) => entry.content ? [ensureContentId(entry.content)] : []));
        })
      : request<WatchlistItem[]>(endpoint, { headers: profileHeaders }).then((response) => {
          if (active) setItems(response.data.flatMap((entry) => entry.content ? [ensureContentId(entry.content)] : []));
        });

    result
      .catch((cause: unknown) => {
        if (active) {
          setLoadError({
            key: requestKey,
            message: cause instanceof Error ? cause.message : "Could not load your library.",
          });
        }
      })
      .finally(() => {
        if (active) setLoadedKey(requestKey);
      });
    return () => {
      active = false;
    };
  }, [isHistory, profileHeaders, requestKey]);

  return (
    <section className="library-page page-container">
      <div className="page-intro">
        <span className="eyebrow">{activeProfile ? `FOR ${activeProfile.name.toUpperCase()}` : "YOUR SPACE"}</span>
        <h1>{isHistory ? "Keep watching." : "Your list."}</h1>
        <p>{isHistory ? "Pick up where the story left off." : "A little collection of things you can’t wait to watch."}</p>
      </div>

      {error ? <div className="page-error" role="alert">{error}<span>Check your profile PIN in the profile menu, then try again.</span></div> : null}
      {loading ? <div className="loading-panel"><span className="spinner" /> Loading your titles…</div> : null}
      {!loading && !error && !items.length ? (
        <div className="empty-state">
          <div className="empty-state__icon">{isHistory ? <Clock3 size={23} /> : <ListVideo size={23} />}</div>
          <h2>{isHistory ? "Nothing in progress." : "Your list is ready when you are."}</h2>
          <p>{isHistory ? "Start a film or episode and it’ll show up here." : "Save titles from their detail page and find them here."}</p>
          <Link className="button button--primary" to="/browse">Explore the collection <ArrowRight size={17} /></Link>
        </div>
      ) : null}

      {!loading && !error && isHistory && history.length ? (
        <div className="library-grid">
          {history.map((entry) => {
            if (!entry.content) return null;
            const content = ensureContentId(entry.content);
            return (
              <div className="history-card" key={entry.id || `${content.id}-${entry.episodeKey}`}>
                <ContentCard content={content} />
                <div className="progress-track" aria-label={`${Math.round((entry.resumeAt / Math.max(entry.durationSeconds, 1)) * 100)} percent watched`}>
                  <span style={{ width: `${Math.min(100, Math.round((entry.resumeAt / Math.max(entry.durationSeconds, 1)) * 100))}%` }} />
                </div>
                <Link
                  className="history-card__resume"
                  to={`/watch/${content.id}?resumeAt=${entry.resumeAt}${entry.episodeKey && entry.episodeKey !== "movie" ? `&episodeKey=${encodeURIComponent(entry.episodeKey)}` : ""}`}
                >
                  Resume <ArrowRight size={15} />
                </Link>
              </div>
            );
          })}
        </div>
      ) : null}

      {!loading && !error && !isHistory && items.length ? (
        <div className="library-grid">
          {items.map((content) => <ContentCard content={content} key={content.id} />)}
        </div>
      ) : null}
    </section>
  );
}
