import { useState, type FormEvent } from "react";
import { ArrowRight, Film, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/authContext";
import { request } from "../lib/api";
import type { Content } from "../lib/types";

const genres = ["action", "adventure", "animation", "comedy", "crime", "documentary", "drama", "fantasy", "horror", "romance", "sci-fi", "thriller"];
const currentYear = new Date().getFullYear();

export default function AdminPage() {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [type, setType] = useState<Content["type"]>("movie");
  const [synopsis, setSynopsis] = useState("");
  const [year, setYear] = useState(String(currentYear));
  const [videoUrl, setVideoUrl] = useState("");
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<Content | null>(null);
  const [busy, setBusy] = useState(false);

  if (user?.role !== "admin") {
    return (
      <section className="page-container">
        <div className="page-error">The content studio is only available to administrators.</div>
        <Link className="quiet-link" to="/browse">Back to NETFLY</Link>
      </section>
    );
  }

  function toggleGenre(genre: string) {
    setSelectedGenres((current) => current.includes(genre)
      ? current.filter((item) => item !== genre)
      : [...current, genre]);
  }

  async function createContent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setCreated(null);
    try {
      const response = await request<Content>("/content", {
        method: "POST",
        body: JSON.stringify({
          type,
          title: title.trim(),
          synopsis: synopsis.trim(),
          releaseYear: Number(year),
          maturityRating: "13+",
          genres: selectedGenres,
          ...(videoUrl.trim() ? { videoUrl: videoUrl.trim(), videoType: videoUrl.includes(".m3u8") ? "hls" : "mp4" } : {}),
        }),
      });
      setCreated(response.data);
      setTitle("");
      setSynopsis("");
      setVideoUrl("");
      setSelectedGenres([]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create this title.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="admin-page page-container">
      <div className="page-intro">
        <span className="eyebrow"><Film size={14} /> ADMIN WORKSPACE</span>
        <h1>Content studio.</h1>
        <p>Bring a new story into the NETFLY collection.</p>
      </div>
      {error ? <div className="page-error" role="alert">{error}</div> : null}
      {created ? (
        <div className="success-note" role="status">
          <span><strong>{created.title}</strong> is now in the catalog.</span>
          <Link to={`/title/${encodeURIComponent(created.slug || created.id)}`}>View title <ArrowRight size={15} /></Link>
        </div>
      ) : null}
      <form className="admin-form" onSubmit={createContent}>
        <label>
          Title name
          <input maxLength={200} onChange={(event) => setTitle(event.target.value)} required value={title} />
        </label>
        <div className="form-row">
          <label>
            Format
            <select onChange={(event) => setType(event.target.value as Content["type"])} value={type}>
              <option value="movie">Movie</option>
              <option value="series">Series</option>
            </select>
          </label>
          <label>
            Release year
            <input max={2100} min={1900} onChange={(event) => setYear(event.target.value)} type="number" value={year} />
          </label>
        </div>
        <label>
          Synopsis
          <textarea maxLength={2000} onChange={(event) => setSynopsis(event.target.value)} rows={4} value={synopsis} />
        </label>
        <label>
          Video source URL (optional)
          <input onChange={(event) => setVideoUrl(event.target.value)} placeholder="https://…" type="url" value={videoUrl} />
        </label>
        <fieldset className="genre-picker">
          <legend>Genres</legend>
          <div>
            {genres.map((genre) => (
              <button
                aria-pressed={selectedGenres.includes(genre)}
                className={selectedGenres.includes(genre) ? "genre-chip genre-chip--active" : "genre-chip"}
                key={genre}
                onClick={() => toggleGenre(genre)}
                type="button"
              >
                {genre}
              </button>
            ))}
          </div>
        </fieldset>
        <button className="button button--primary" disabled={busy} type="submit">
          <Plus size={17} /> {busy ? "Adding title…" : "Add to catalog"}
        </button>
      </form>
    </section>
  );
}
