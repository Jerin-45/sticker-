"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  KeyRound,
  LogOut,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  getServices,
  isCloudinaryConfigured,
  isFirebaseConfigured,
} from "@/lib/firebase";
import { formatShortDate, type StoreSettings } from "@/lib/shared";
import { Field, inputClass, SectionCard, ToggleRow } from "./SettingsUI";

interface SecurityTabProps {
  settings: StoreSettings;
  errors: Record<string, string>;
  onChange: (updater: (prev: StoreSettings) => StoreSettings) => void;
}

export function SecurityTab({ settings, errors, onChange }: SecurityTabProps) {
  const sec = settings.security;
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [pwdFeedback, setPwdFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const setSec = (patch: Partial<typeof sec>) =>
    onChange((prev) => ({
      ...prev,
      security: { ...prev.security, ...patch },
    }));

  const handlePasswordUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPwd.length < 8) {
      setPwdFeedback({ ok: false, text: "New password must be at least 8 characters." });
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdFeedback({ ok: false, text: "New passwords do not match." });
      return;
    }
    setSec({ lastPasswordChangedAt: new Date().toISOString() });
    setCurrentPwd("");
    setNewPwd("");
    setConfirmPwd("");
    setPwdFeedback({
      ok: true,
      text: "Demo password timestamp updated. Live password changes will use Firebase Authentication.",
    });
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth/session", { method: "DELETE" }).catch(() => {});
    await getServices().auth.signOut();
    window.location.href = "/admin/login";
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#FFD600] bg-[#FFD600]/15 p-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#111111] shrink-0 mt-0.5" />
        <div className="text-xs text-[#111111] space-y-1">
          <p className="font-semibold">Demo Authentication Mode</p>
          <p>
            Passwords and API secrets are never stored or exposed in browser storage. Production
            authentication will use Firebase Authentication with server-verified admin claims.
          </p>
        </div>
      </div>

      <SectionCard
        title="Admin Profile & Session"
        subtitle="Manage owner profile details and active session controls."
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Admin Name" required error={errors["security.adminName"]}>
            <input
              value={sec.adminName}
              onChange={(e) => setSec({ adminName: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Admin Email" required error={errors["security.adminEmail"]}>
            <input
              type="email"
              value={sec.adminEmail}
              onChange={(e) => setSec({ adminEmail: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Role" error={errors["security.roleLabel"]}>
            <input
              value={sec.roleLabel}
              onChange={(e) => setSec({ roleLabel: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field
            label="Session Timeout (Minutes)"
            error={errors["security.sessionTimeoutMinutes"]}
          >
            <input
              type="number"
              min={15}
              max={1440}
              value={sec.sessionTimeoutMinutes}
              onChange={(e) =>
                setSec({ sessionTimeoutMinutes: Math.max(15, Number(e.target.value)) })
              }
              className={`${inputClass} font-mono`}
            />
          </Field>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-hairline">
          <p className="text-xs text-ink-muted">
            Current Session: <span className="font-medium text-ink">Active Browser Session</span> ·
            Last password update: {formatShortDate(sec.lastPasswordChangedAt)}
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-canvas px-3.5 py-2 text-xs font-semibold text-ink hover:border-[#111111] hover:text-[#111111] transition-colors min-h-[38px]"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out Admin
          </button>
        </div>
      </SectionCard>

      <SectionCard
        title="Change Password (Demo / Firebase Ready)"
        subtitle="Prepared for Firebase Authentication updatePassword()."
      >
        <form onSubmit={handlePasswordUpdate} className="space-y-4 max-w-md">
          <Field label="Current Password">
            <input
              type="password"
              value={currentPwd}
              onChange={(e) => setCurrentPwd(e.target.value)}
              className={inputClass}
              placeholder="••••••••"
            />
          </Field>
          <Field label="New Password">
            <input
              type="password"
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
              className={inputClass}
              placeholder="Minimum 8 characters"
            />
          </Field>
          <Field label="Confirm New Password">
            <input
              type="password"
              value={confirmPwd}
              onChange={(e) => setConfirmPwd(e.target.value)}
              className={inputClass}
              placeholder="Re-enter new password"
            />
          </Field>
          {pwdFeedback && (
            <p
              className={`text-xs font-medium ${
                pwdFeedback.ok ? "text-[#111111]" : "text-[#111111]"
              }`}
            >
              {pwdFeedback.text}
            </p>
          )}
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-ink text-white px-4 py-2.5 text-xs font-semibold hover:bg-vermilion transition-colors min-h-[40px]"
          >
            <KeyRound className="w-3.5 h-3.5" /> Update Password
          </button>
        </form>
      </SectionCard>

      <SectionCard
        title="Staff Account Management"
        subtitle="Multi-staff roles (Order Manager, Print Operator) will unlock with Firebase Authentication."
      >
        <ToggleRow
          label="Prepare Staff Role Access"
          description="Enable staff account invitations once Firebase Authentication & Custom Claims are connected."
          checked={sec.staffAccountsEnabled}
          onChange={(staffAccountsEnabled) => setSec({ staffAccountsEnabled })}
        />
        <div className="rounded-lg border border-dashed border-hairline bg-canvas/50 p-4 flex items-center gap-3 text-xs text-ink-muted">
          <Users className="w-4 h-4 shrink-0 text-ink" />
          <span>
            No additional staff accounts configured in Demo Mode. Primary owner:{" "}
            <strong className="text-ink">{sec.adminEmail}</strong>
          </span>
        </div>
      </SectionCard>
    </div>
  );
}

export function SystemTab({
  settings,
  onRequestReset,
}: {
  settings: StoreSettings;
  onRequestReset: () => void;
}) {
  const services = getServices();
  const firebaseClientReady = isFirebaseConfigured();
  const cloudinaryUnsignedReady = isCloudinaryConfigured();
  const [serverStatus, setServerStatus] = useState<{
    firebaseClientConfigured?: boolean;
    firebaseAdminConfigured?: boolean;
    cloudinarySignedConfigured?: boolean;
    whatsappConfigured?: boolean;
    razorpayConfigured?: boolean;
  } | null>(null);

  React.useEffect(() => {
    fetch("/api/admin/integrations", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setServerStatus(data);
      })
      .catch(() => {});
  }, []);

  const firebaseReady =
    firebaseClientReady && Boolean(serverStatus?.firebaseAdminConfigured);
  const cloudinaryReady =
    Boolean(serverStatus?.cloudinarySignedConfigured) || cloudinaryUnsignedReady;
  const whatsappReady = Boolean(
    serverStatus?.whatsappConfigured ||
      settings.notifications.whatsappCloudApiConfigured
  );
  const razorpayReady = Boolean(serverStatus?.razorpayConfigured);
  const isProd = process.env.NODE_ENV === "production";

  const integrations = [
    {
      name: "Data Provider",
      status:
        services.mode === "mock" && !serverStatus?.firebaseAdminConfigured
          ? "Demo Mode (Shared Local Backend)"
          : "Connected (Firestore)",
      badge:
        services.mode === "mock" && !serverStatus?.firebaseAdminConfigured
          ? "demo"
          : "connected",
    },
    {
      name: "Firebase Authentication",
      status: firebaseReady
        ? "Connected (Verified with admins collection)"
        : firebaseClientReady
          ? "Partial (Add Firebase Admin SDK keys)"
          : "Not Configured",
      badge: firebaseReady ? "connected" : "unconfigured",
    },
    {
      name: "Firestore Database",
      status: firebaseReady
        ? "Connected (Persistent)"
        : serverStatus?.firebaseAdminConfigured
          ? "Server Connected (Add NEXT_PUBLIC_FIREBASE_* keys)"
          : "Not Configured",
      badge: firebaseReady ? "connected" : "unconfigured",
    },
    {
      name: "Cloudinary Media",
      status: serverStatus?.cloudinarySignedConfigured
        ? "Connected (Signed Uploads)"
        : cloudinaryUnsignedReady
          ? "Connected (Unsigned Preset)"
          : "Not Configured (Local Preview)",
      badge: cloudinaryReady ? "connected" : "unconfigured",
    },
    {
      name: "WhatsApp Business API",
      status: whatsappReady ? "Connected (Cloud API)" : "Not Configured (Manual wa.me Fallback)",
      badge: whatsappReady ? "connected" : "unconfigured",
    },
    {
      name: "Payment Integration (Razorpay)",
      status: razorpayReady
        ? "Configured"
        : settings.payment.isDemoPayment
          ? "Demo Mode (Not Connected)"
          : "Not Configured",
      badge: razorpayReady ? "connected" : "demo",
    },
  ] as const;

  return (
    <div className="space-y-6">
      <SectionCard
        title="System & Cloud Integration Status"
        subtitle="Live status of backend, storage, messaging, and payment providers."
      >
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {integrations.map((item) => (
            <div
              key={item.name}
              className="rounded-xl border border-hairline bg-canvas/60 p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  {item.name}
                </p>
                {item.badge === "connected" ? (
                  <CheckCircle2 className="w-4 h-4 text-[#111111] shrink-0" />
                ) : (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-mono font-semibold ${
                      item.badge === "demo"
                        ? "bg-[#FFD600]/20 text-[#111111]"
                        : "bg-neutral-200 text-neutral-700"
                    }`}
                  >
                    {item.badge === "demo" ? "Demo Mode" : "Not Configured"}
                  </span>
                )}
              </div>
              <p className="font-display font-bold text-sm text-ink">{item.status}</p>
            </div>
          ))}
        </div>
      </SectionCard>

      {!isProd && services.mode === "mock" && (
        <section className="rounded-xl border-2 border-[#111111]/25 bg-[#111111]/5/60 p-5 space-y-3">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-[#111111] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-display font-bold text-base text-[#111111]">
                Danger Zone — Demo Environment Only
              </h3>
              <p className="text-xs text-[#111111] leading-relaxed">
                Resetting demo data restores all Business Settings, products, orders, and coupons
                back to the initial seed. This action cannot be undone and is automatically hidden
                in production builds.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRequestReset}
            className="inline-flex items-center gap-2 rounded-lg bg-[#111111]/5 text-white px-4 py-2.5 text-xs font-semibold hover:bg-[#111111]/5 transition-colors min-h-[42px]"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset All Demo Data
          </button>
        </section>
      )}
    </div>
  );
}
