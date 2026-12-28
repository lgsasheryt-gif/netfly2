export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  createdAt?: string;
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
  tokenType: "Bearer";
}

export interface Profile {
  id?: string;
  _id?: string;
  name: string;
  avatarUrl?: string;
  maturityRating: string;
  isKids: boolean;
  hasPin?: boolean;
}

export interface Episode {
  id?: string;
  episodeNumber: number;
  title: string;
  synopsis?: string;
  durationSeconds?: number;
  videoUrl?: string;
  videoType?: "hls" | "mp4";
}

export interface Season {
  seasonNumber: number;
  title?: string;
  episodes: Episode[];
}

export interface Content {
  id: string;
  _id?: string;
  tmdbId?: number;
  slug?: string;
  title: string;
  type: "movie" | "series";
  synopsis?: string;
  genres?: string[];
  releaseYear?: number;
  maturityRating?: string;
  ratingAverage?: number;
  posterUrl?: string;
  backdropUrl?: string;
  trailerUrl?: string;
  videoUrl?: string;
  videoType?: "hls" | "mp4";
  durationSeconds?: number;
  seasons?: Season[];
  isFeatured?: boolean;
  isTrending?: boolean;
  viewsCount?: number;
}

export interface HistoryEntry {
  id?: string;
  content: Content | null;
  resumeAt: number;
  durationSeconds: number;
  completed: boolean;
  episodeKey?: string;
  lastWatchedAt?: string;
}

export interface SubscriptionPlan {
  name: string;
  priceMonthly: number;
  maxProfiles: number;
  videoQuality: string;
  canStream: boolean;
}

export interface Subscription {
  id: string;
  plan: string;
  planName: string;
  priceMonthly: number;
  videoQuality: string;
  maxProfiles: number;
  canStream: boolean;
  status: "active" | "canceled" | "expired";
  currentPeriodEnd: string | null;
}

export interface StreamGrant {
  content: Pick<Content, "id" | "slug" | "title" | "type" | "maturityRating">;
  media: {
    videoType: "hls" | "mp4";
    durationSeconds: number | null;
    url: string | null;
  };
  playback: {
    url: string;
    expiresInSeconds: number;
  };
}

export function profileId(profile: Profile): string {
  return profile.id ?? profile._id ?? "";
}

export function ensureContentId(content: Content): Content {
  const id = content.id || content._id;
  if (!id) throw new Error("The API returned a title without an id.");
  return { ...content, id };
}
