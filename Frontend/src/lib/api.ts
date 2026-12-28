import type { ApiEnvelope, Tokens } from "./types";

const API_BASE = (import.meta.env.VITE_API_URL || "/api/v1").replace(/\/$/, "");
const ACCESS_TOKEN_KEY = "netfly.accessToken";
const REFRESH_TOKEN_KEY = "netfly.refreshToken";
let refreshInFlight: Promise<boolean> | null = null;

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function getTokens(): Tokens | null {
  const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY);
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
  if (!accessToken && !refreshToken) return null;
  return {
    accessToken: accessToken ?? "",
    refreshToken: refreshToken ?? "",
    tokenType: "Bearer",
  };
}

export function saveTokens(tokens: Tokens): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
}

export function clearTokens(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isPaginationMeta(
  value: unknown,
): value is NonNullable<ApiEnvelope<unknown>["meta"]> {
  return (
    isRecord(value) &&
    typeof value.page === "number" &&
    typeof value.limit === "number" &&
    typeof value.total === "number" &&
    typeof value.totalPages === "number"
  );
}

async function readPayload(response: Response): Promise<ApiEnvelope<unknown> | null> {
  const text = await response.text();
  if (!text) return null;

  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    return null;
  }

  if (
    !isRecord(payload) ||
    typeof payload.success !== "boolean" ||
    typeof payload.message !== "string" ||
    !("data" in payload)
  ) {
    return null;
  }
  return {
    success: payload.success,
    message: payload.message,
    data: payload.data,
    ...(isPaginationMeta(payload.meta) ? { meta: payload.meta } : {}),
  };
}

async function renewAccessToken(): Promise<boolean> {
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
  if (!refreshToken) return false;

  const response = await fetch(`${API_BASE}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });
  const payload = await readPayload(response);
  const data = payload?.data;
  if (
    !response.ok ||
    !payload?.success ||
    !isRecord(data) ||
    !isRecord(data.tokens) ||
    typeof data.tokens.accessToken !== "string" ||
    typeof data.tokens.refreshToken !== "string"
  ) {
    clearTokens();
    return false;
  }

  saveTokens({
    accessToken: data.tokens.accessToken,
    refreshToken: data.tokens.refreshToken,
    tokenType: "Bearer",
  });
  return true;
}

function refreshAccessToken(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = renewAccessToken().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

export async function request<T>(
  path: string,
  init: RequestInit = {},
  allowRefresh = true,
): Promise<ApiEnvelope<T>> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY);
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  const response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (
    response.status === 401 &&
    allowRefresh &&
    !["/auth/login", "/auth/register", "/auth/refresh", "/auth/logout"].includes(path)
  ) {
    if (await refreshAccessToken()) return request<T>(path, init, false);
  }

  const payload = await readPayload(response);
  if (!response.ok || !payload?.success) {
    throw new ApiError(
      payload?.message || `Request failed (${response.status})`,
      response.status,
    );
  }
  return payload as ApiEnvelope<T>;
}
