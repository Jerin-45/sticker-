"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { getServices } from "@genz/firebase";
import { isAuthorizedAdmin } from "@/lib/authGuard";
import { adminPath } from "@/lib/paths";

const ALLOW_DEMO_LOGIN = process.env.NODE_ENV !== "production";

export default function AdminLoginPage() {
  const router = useRouter();
  const services = getServices();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const establishSession = async (payload: {
    email: string;
    password?: string;
    isDemo?: boolean;
  }) => {
    const res = await fetch(adminPath("/api/auth/session"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(err.error || "Sign in failed.");
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      const signed = await services.auth.signIn(email, password);
      if (!isAuthorizedAdmin(signed)) {
        await services.auth.signOut();
        setAuthError(
          "This account does not have admin access. In Demo Mode, use admin@genzposters.in."
        );
        return;
      }
      await establishSession({ email: signed.email, password });
      const params = new URLSearchParams(window.location.search);
      const nextPath = params.get("next");
      router.replace(nextPath && nextPath.startsWith("/") ? nextPath : "/");
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Sign in failed. Please check your credentials."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setAuthError(null);
    setSubmitting(true);
    try {
      const signed = await services.auth.signIn("admin@genzposters.in", "demo-admin");
      await establishSession({ email: signed.email, isDemo: true });
      const params = new URLSearchParams(window.location.search);
      const nextPath = params.get("next");
      router.replace(nextPath && nextPath.startsWith("/") ? nextPath : "/");
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Demo sign in failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#111111] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#E5E5E5] bg-white p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="h-11 w-11 rounded-xl bg-[#111111] text-white font-display font-bold text-base flex items-center justify-center shrink-0">
            GZ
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
              className="w-full rounded-xl bg-[#FAF9F6] border border-[#E5E5E5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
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
              className="w-full rounded-xl bg-[#FAF9F6] border border-[#E5E5E5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
            />
          </div>
          {authError && (
            <p role="alert" className="text-xs font-medium text-[#FF5722]">
              {authError}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#FF5722] text-white py-3 text-sm font-semibold hover:bg-[#E64A19] disabled:opacity-60 transition-colors"
          >
            {submitting ? "Signing In..." : "Sign In to Admin Portal"}
          </button>
        </form>

        {ALLOW_DEMO_LOGIN && services.mode === "mock" && (
          <div className="rounded-xl border border-[#E5E5E5] bg-[#FAF9F6] p-4 space-y-2.5">
            <div className="flex items-start gap-2 text-xs text-[#111111]">
              <Lock className="w-4 h-4 text-[#FF5722] shrink-0 mt-0.5" />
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
