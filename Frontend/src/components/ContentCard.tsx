import { Info, Play, Star } from "lucide-react";
import { Link } from "react-router-dom";
import type { Content } from "../lib/types";

function toneFor(title: string): string {
  const tones = ["plum", "blue", "ember", "teal", "rose"];
  const hash = [...title].reduce((sum, character) => sum + character.charCodeAt(0), 0);
  return tones[hash % tones.length];
}

export function ContentCard({
  content,
  onImageError,
}: {
  content: Content;
  onImageError?: (content: Content) => void;
}) {
  const image = content.posterUrl || content.backdropUrl;
  const card = (
    <>
      <div className={`content-card__art tone-${toneFor(content.title)}`}>
        {image ? (
          <img
            alt=""
            loading="lazy"
            onError={(event) => {
              event.currentTarget.style.display = "none";
              onImageError?.(content);
            }}
            src={image}
          />
        ) : null}
        <span className="content-card__fallback">{content.title}</span>
        <span className="content-card__play" aria-hidden="true">
          {content.tmdbId ? <Info size={18} /> : <Play size={20} fill="currentColor" />}
        </span>
        <span className="content-card__type">
          {content.tmdbId ? "TMDB" : content.type === "series" ? "SERIES" : "FILM"}
        </span>
      </div>
      <div className="content-card__meta">
        <div>
          <strong>{content.title}</strong>
          <span>{content.releaseYear ?? "NETFLY Original"}</span>
        </div>
        {content.ratingAverage ? (
          <span className="content-card__rating">
            <Star size={13} fill="currentColor" />
            {content.ratingAverage.toFixed(1)}
          </span>
        ) : null}
      </div>
    </>
  );

  return <Link className="content-card" to={`/title/${encodeURIComponent(content.tmdbId ? `tmdb-${content.tmdbId}` : content.slug || content.id)}`}>{card}</Link>;
}
