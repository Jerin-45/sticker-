"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import {
  getFirebaseClient,
  getServices,
  isFirebaseConfigured,
} from "@/lib/firebase";
import { isAuthorizedAdmin } from "@/lib/admin/authGuard";

const IS_PRODUCTION = process.env.NODE_ENV === "production";

export default function AdminLoginPage() {
  const router = useRouter();
  const services = getServices();
  const firebaseConfigured = isFirebaseConfigured();
  const showDevDemoLogin = !IS_PRODUCTION && !firebaseConfigured && services.mode === "mock";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const establishSession = async (payload: {
    email: string;
    password?: string;
    idToken?: string;
    isDemo?: boolean;
  }) => {
    const res = await fetch("/api/admin/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
      };
      const codeSuffix = err.code ? ` (${err.code})` : "";
      throw new Error(`${err.error || "Sign in failed."}${codeSuffix}`);
    }
  };

  const redirectToAdmin = () => {
    const params = new URLSearchParams(window.location.search);
    const nextPath = params.get("next");
    router.replace(nextPath && nextPath.startsWith("/admin") ? nextPath : "/admin");
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      if (IS_PRODUCTION && !firebaseConfigured) {
        setAuthError(
          "Firebase Web configuration is missing in production (ERR_FIREBASE_CLIENT_UNCONFIGURED)."
        );
        return;
      }

      if (firebaseConfigured) {
        const signed = await services.auth.signIn(email, password);
        const client = getFirebaseClient();
        const idToken = await client?.auth.currentUser?.getIdToken(true);
        if (!idToken) {
          await services.auth.signOut();
          setAuthError(
            "Unable to retrieve Firebase ID token (ERR_ID_TOKEN_MISSING)."
          );
          return;
        }
        try {
          await establishSession({ email: signed.email, idToken });
        } catch (err) {
          await services.auth.signOut();
          throw err;
        }
        redirectToAdmin();
        return;
      }

      // Local development demo fallback only (never reachable in production)
      const signed = await services.auth.signIn(email, password);
      if (!isAuthorizedAdmin(signed)) {
        await services.auth.signOut();
        setAuthError("This account does not have admin access (ERR_DEV_NOT_ALLOWLISTED).");
        return;
      }
      await establishSession({ email: signed.email, password });
      redirectToAdmin();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Sign in failed. Please check your credentials."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    if (!showDevDemoLogin) return;
    setAuthError(null);
    setSubmitting(true);
    try {
      const signed = await services.auth.signIn("admin@genzposters.in", "demo-admin");
      await establishSession({ email: signed.email, isDemo: true });
      redirectToAdmin();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Demo sign in failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#E5E5E5] bg-white p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="h-11 w-11 rounded-xl bg-[#111111] p-1.5 flex items-center justify-center shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/genz-logo.png"
              alt="GENZ POSTERS"
              className="h-full w-full object-contain"
            />
          </span>
          <div>
            <h1 className="font-display font-bold text-xl tracking-tight leading-none">
              GENZ POSTERS
            </h1>
            <p className="text-xs text-[#6B6B6B] mt-1">
              Private Admin Portal · Your Space. Your Vibe.
            </p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs font-semibold text-[#111111] mb-1.5"
            >
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="admin@genzposters.in"
              className="w-full rounded-xl bg-[#FFFFFF] border border-[#E5E5E5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
            />
          </div>
          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold text-[#111111] mb-1.5"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
              className="w-full rounded-xl bg-[#FFFFFF] border border-[#E5E5E5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
            />
          </div>
          {authError && (
            <p role="alert" className="text-xs font-medium text-[#111111]">
              {authError}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#FFD600] text-[#111111] py-3 text-sm font-semibold hover:bg-[#E6C100] disabled:opacity-60 transition-colors"
          >
            {submitting ? "Signing In..." : "Sign In to Admin Portal"}
          </button>
        </form>

        {showDevDemoLogin && (
          <div className="rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] p-4 space-y-2.5">
            <div className="flex items-start gap-2 text-xs text-[#111111]">
              <Lock className="w-4 h-4 text-[#111111] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  Demo Login (Local Development Only)
                </p>
                <p className="text-[#6B6B6B] mt-0.5">
                  Disabled in production builds. Sign in for local demonstration.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={handleDemoLogin}
              className="w-full rounded-xl bg-[#111111] text-white py-2.5 text-xs font-semibold hover:bg-[#111111]/90 disabled:opacity-60 transition-colors"
            >
              Continue with Demo Admin
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
