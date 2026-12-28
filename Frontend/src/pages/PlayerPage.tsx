import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Maximize2, Pause, Play } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useAppContext } from "../context/AppContext";
import { request } from "../lib/api";
import type { StreamGrant } from "../lib/types";

export default function PlayerPage() {
  const { contentId = "" } = useParams();
  const [query] = useSearchParams();
  const { profileHeaders } = useAppContext();
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastSavedAt = useRef(0);
  const [grantResult, setGrantResult] = useState<{ key: string; value: StreamGrant } | null>(null);
  const [loadedKey, setLoadedKey] = useState("");
  const [loadError, setLoadError] = useState<{ key: string; message: string } | null>(null);
  const [saveError, setSaveError] = useState("");
  const [playing, setPlaying] = useState(false);
  const resumeAt = Number(query.get("resumeAt") || 0);
  const keyMatch = /^s(\d+)e(\d+)$/.exec(query.get("episodeKey") || "");
  const season = Number(query.get("season") || keyMatch?.[1] || 0);
  const episode = Number(query.get("episode") || keyMatch?.[2] || 0);
  const requestKey = `${contentId}|${season}|${episode}|${profileHeaders["X-Profile-Id"] || ""}`;
  const grant = grantResult?.key === requestKey ? grantResult.value : null;
  const loading = loadedKey !== requestKey;
  const error = loadError?.key === requestKey ? loadError.message : "";

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (season) params.set("season", String(season));
    if (episode) params.set("episode", String(episode));
    const suffix = params.size ? `?${params.toString()}` : "";
    request<StreamGrant>(`/stream/${encodeURIComponent(contentId)}${suffix}`, { headers: profileHeaders })
      .then((response) => {
        if (active) setGrantResult({ key: requestKey, value: response.data });
      })
      .catch((cause: unknown) => {
        if (active) {
          setLoadError({
            key: requestKey,
            message: cause instanceof Error ? cause.message : "Could not start playback.",
          });
        }
      })
      .finally(() => {
        if (active) setLoadedKey(requestKey);
      });
    return () => {
      active = false;
    };
  }, [contentId, episode, profileHeaders, requestKey, season]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !grant) return;
    let cancelled = false;
    let destroyHls: (() => void) | undefined;
    if (grant.media.videoType === "hls" && !video.canPlayType("application/vnd.apple.mpegurl")) {
      import("hls.js/light")
        .then(({ default: Hls }) => {
          if (cancelled) return;
          if (!Hls.isSupported()) {
            setSaveError("This browser does not support HLS playback.");
            return;
          }
          const hls = new Hls();
          hls.loadSource(grant.playback.url);
          hls.attachMedia(video);
          destroyHls = () => hls.destroy();
        })
        .catch((cause: unknown) => {
          setSaveError(cause instanceof Error ? cause.message : "Could not load HLS playback support.");
        });
    } else {
      video.src = grant.playback.url;
    }
    return () => {
      cancelled = true;
      destroyHls?.();
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [grant]);

  async function saveProgress(video: HTMLVideoElement) {
    if (!video.duration || !Number.isFinite(video.duration)) return;
    setSaveError("");
    const body = {
      resumeAt: video.currentTime,
      durationSeconds: video.duration,
      ...(season && episode ? { season, episode } : {}),
    };
    try {
      await request(`/history/${encodeURIComponent(contentId)}/progress`, {
        method: "PUT",
        headers: profileHeaders,
        body: JSON.stringify(body),
      });
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "Playback progress could not be saved.");
    }
  }

  async function markComplete() {
    try {
      await request(`/history/${encodeURIComponent(contentId)}/complete`, {
        method: "PATCH",
        headers: profileHeaders,
        body: JSON.stringify(season && episode ? { season, episode } : {}),
      });
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "Playback completion could not be saved.");
    }
  }

  function updateProgress(video: HTMLVideoElement) {
    if (video.currentTime - lastSavedAt.current < 20) return;
    lastSavedAt.current = video.currentTime;
    void saveProgress(video);
  }

  function resumePlayback(video: HTMLVideoElement) {
    if (resumeAt > 0 && video.duration > resumeAt + 10) video.currentTime = resumeAt;
  }

  async function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) await video.play();
    else video.pause();
  }

  async function toggleFullscreen() {
    const video = videoRef.current;
    if (!video) return;
    if (document.fullscreenElement) await document.exitFullscreen();
    else await video.requestFullscreen();
  }

  return (
    <section className="player-page">
      <div className="player-topline">
        <Link className="quiet-link" to={grant ? `/title/${encodeURIComponent(grant.content.slug || grant.content.id)}` : "/browse"}>
          <ArrowLeft size={16} /> Back to title
        </Link>
        {grant ? <span>{grant.content.title}{season && episode ? ` · S${season} E${episode}` : ""}</span> : null}
      </div>
      {loading ? <div className="player-loading"><span className="spinner" /> Preparing your stream…</div> : null}
      {error ? (
        <div className="player-blocked">
          <span className="eyebrow">A LITTLE PAUSE</span>
          <h1>{error.includes("plan") || error.includes("subscription") ? "Choose a plan to press play." : "We couldn’t start this title."}</h1>
          <p>{error}</p>
          {error.includes("plan") || error.includes("subscription") ? (
            <Link className="button button--primary" to="/plans">Explore plans</Link>
          ) : (
            <Link className="button button--glass" to="/browse">Back to browse</Link>
          )}
        </div>
      ) : null}
      {grant ? (
        <>
          {grant.media.url ? (
            <div className="video-frame">
              <video
                autoPlay
                controls
                onEnded={() => void markComplete()}
                onLoadedMetadata={(event) => resumePlayback(event.currentTarget)}
                onPause={(event) => {
                  setPlaying(false);
                  if (!event.currentTarget.ended) void saveProgress(event.currentTarget);
                }}
                onPlay={() => setPlaying(true)}
                onTimeUpdate={(event) => updateProgress(event.currentTarget)}
                playsInline
                ref={videoRef}
              />
              <div className="video-frame__overlay">
                <span>{playing ? <Pause size={15} /> : <Play size={15} fill="currentColor" />} NETFLY PLAYER</span>
                <button aria-label={playing ? "Pause playback" : "Resume playback"} className="icon-button" onClick={() => void togglePlayback()} type="button">
                  {playing ? <Pause size={18} /> : <Play size={18} fill="currentColor" />}
                </button>
                <button aria-label="Toggle fullscreen" className="icon-button" onClick={() => void toggleFullscreen()} type="button">
                  <Maximize2 size={18} />
                </button>
              </div>
            </div>
          ) : (
            <div className="player-blocked">
              <h1>Playback isn’t available yet.</h1>
              <p>This title doesn’t have a video source configured.</p>
              <Link className="button button--glass" to={`/title/${encodeURIComponent(grant.content.slug || grant.content.id)}`}>Back to title</Link>
            </div>
          )}
          {saveError ? <p className="inline-error player-save-error" role="status">{saveError}</p> : null}
        </>
      ) : null}
    </section>
  );
}
