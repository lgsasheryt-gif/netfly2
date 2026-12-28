import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ApiError, clearTokens, getTokens, request, saveTokens } from "../lib/api";
import type { Tokens, User } from "../lib/types";
import { AuthContext } from "./authContext";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(() => Boolean(getTokens()));
  const [restoreError, setRestoreError] = useState("");

  useEffect(() => {
    if (!getTokens()) return;

    request<User>("/auth/me")
      .then((response) => setUser(response.data))
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) clearTokens();
        setRestoreError(error instanceof Error ? error.message : "Could not restore your session.");
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const response = await request<{ user: User; tokens: Tokens }>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      },
      false,
    );
    saveTokens(response.data.tokens);
    setUser(response.data.user);
    setRestoreError("");
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const response = await request<{ user: User; tokens: Tokens }>(
      "/auth/register",
      {
        method: "POST",
        body: JSON.stringify({ name, email, password }),
      },
      false,
    );
    saveTokens(response.data.tokens);
    setUser(response.data.user);
    setRestoreError("");
  }, []);

  const logout = useCallback(async () => {
    const tokens = getTokens();
    try {
      if (tokens?.refreshToken) {
        await request(
          "/auth/logout",
          {
            method: "POST",
            body: JSON.stringify({ refreshToken: tokens.refreshToken }),
          },
          false,
        );
      }
    } finally {
      clearTokens();
      setUser(null);
      localStorage.removeItem("netfly.profileId");
      localStorage.removeItem("netfly.profilePin");
    }
  }, []);

  const value = useMemo(
    () => ({ user, loading, restoreError, login, register, logout }),
    [user, loading, restoreError, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
