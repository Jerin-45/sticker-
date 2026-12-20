"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getServices } from "@genz/firebase";
import type { UserProfile } from "@genz/shared";

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  mode: "mock" | "firebase";
  signIn: (email: string, password: string) => Promise<UserProfile>;
  signUp: (
    email: string,
    password: string,
    displayName: string,
    phone?: string
  ) => Promise<UserProfile>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const services = getServices();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    services.auth.getCurrentUser().then((u) => {
      if (active) {
        setUser(u);
        setLoading(false);
      }
    });
    const unsubscribe = services.auth.onAuthChanged((u) => {
      if (active) setUser(u);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [services]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const u = await services.auth.signIn(email, password);
      setUser(u);
      return u;
    },
    [services]
  );

  const signUp = useCallback(
    async (email: string, password: string, displayName: string, phone?: string) => {
      const u = await services.auth.signUp(email, password, displayName, phone);
      setUser(u);
      return u;
    },
    [services]
  );

  const signOut = useCallback(async () => {
    await services.auth.signOut();
    setUser(null);
  }, [services]);

  return (
    <AuthContext.Provider
      value={{ user, loading, mode: services.mode, signIn, signUp, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
