"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { AuthSession, UserProfile } from "@/types/domain";

type AuthContextValue = {
  session: AuthSession | null;
  loading: boolean;
  error: string | null;
  login: (
    email: string,
    password: string,
    enterpriseIdentifier: string,
  ) => Promise<boolean>;
  logout: () => void;
  updateUser: (user: UserProfile) => void;
};

const storageKey = "assisto-auth-session";
const AuthContext = createContext<AuthContextValue | null>(null);

async function readApiError(response: Response, fallback: string) {
  try {
    const payload = (await response.json()) as { error?: string };
    return payload.error ?? fallback;
  } catch {
    return fallback;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() => {
    if (typeof window === "undefined") {
      return null;
    }

    const storedSession = window.localStorage.getItem(storageKey);

    if (!storedSession) {
      return null;
    }

    try {
      return JSON.parse(storedSession) as AuthSession;
    } catch {
      window.localStorage.removeItem(storageKey);
      return null;
    }
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = useCallback(
    async (email: string, password: string, enterpriseIdentifier: string) => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, enterpriseIdentifier }),
        });

        if (!response.ok) {
          throw new Error(await readApiError(response, "Connexion impossible."));
        }

        const payload = (await response.json()) as { data: AuthSession };
        setSession(payload.data);
        window.localStorage.setItem(storageKey, JSON.stringify(payload.data));
        return true;
      } catch (requestError) {
        setError(
          requestError instanceof Error ? requestError.message : "Erreur inconnue.",
        );
        return false;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const logout = useCallback(() => {
    setSession(null);
    setError(null);
    window.localStorage.removeItem(storageKey);
  }, []);

  const updateUser = useCallback((user: UserProfile) => {
    setSession((currentSession) => {
      if (!currentSession) {
        return currentSession;
      }

      const nextSession = { ...currentSession, user };
      window.localStorage.setItem(storageKey, JSON.stringify(nextSession));
      return nextSession;
    });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ session, loading, error, login, logout, updateUser }),
    [session, loading, error, login, logout, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }

  return context;
}
