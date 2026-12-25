"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Save,
  XCircle,
} from "lucide-react";
import { getServices } from "@/lib/firebase";
import {
  DEMO_SETTINGS,
  storeSettingsSchema,
  syncTopLevelStoreSettings,
  type StoreSettings,
} from "@/lib/shared";
import {
  ConfirmDialog,
  SETTINGS_TABS,
  type SettingsTabId,
} from "@/components/admin/settings/SettingsUI";
import {
  ContactTab,
  GeneralTab,
  SocialTab,
} from "@/components/admin/settings/GeneralAndContactTabs";
import {
  PaymentTab,
  ShippingTab,
  StorefrontTab,
} from "@/components/admin/settings/CommerceTabs";
import {
  CustomPrintingTab,
  NotificationsTab,
  PoliciesTab,
} from "@/components/admin/settings/OperationsTabs";
import { SecurityTab, SystemTab } from "@/components/admin/settings/AdminSystemTabs";

const PATH_PREFIX_TO_TAB: Array<[string, SettingsTabId]> = [
  ["general", "general"],
  ["contact", "contact"],
  ["social", "social"],
  ["shipping", "shipping"],
  ["payment", "payment"],
  ["storefront", "storefront"],
  ["customPrinting", "custom-printing"],
  ["notifications", "notifications"],
  ["policies", "policies"],
  ["security", "security"],
];

export default function AdminSettingsPage() {
  const services = getServices();
  const [activeTab, setActiveTab] = useState<SettingsTabId>("general");
  const [saved, setSaved] = useState<StoreSettings>(DEMO_SETTINGS);
  const [draft, setDraft] = useState<StoreSettings>(DEMO_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    services.settings
      .getSettings()
      .then((loaded) => {
        if (!mounted) return;
        setSaved(loaded);
        setDraft(loaded);
      })
      .catch(() => {
        if (!mounted) return;
        setToast({ type: "error", text: "Failed to load saved business settings." });
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [services]);

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(saved),
    [draft, saved]
  );

  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 4000);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setToast(null);
    const synced = syncTopLevelStoreSettings(draft);
    const parsed = storeSettingsSchema.safeParse(synced);

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".");
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      const firstPath = parsed.error.issues[0]?.path[0];
      if (typeof firstPath === "string") {
        const matched = PATH_PREFIX_TO_TAB.find(([prefix]) => prefix === firstPath);
        if (matched) setActiveTab(matched[1]);
      }
      showToast(
        "error",
        parsed.error.issues[0]?.message ?? "Please fix the highlighted validation errors."
      );
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      const updated = await services.settings.updateSettings(parsed.data);
      setSaved(updated);
      setDraft(updated);
      showToast("success", "Business settings saved and synced to the storefront.");
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Could not save settings. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCancelChanges = () => {
    if (!isDirty) return;
    setConfirmDiscardOpen(true);
  };

  const confirmDiscard = () => {
    setDraft(saved);
    setFieldErrors({});
    setConfirmDiscardOpen(false);
    showToast("success", "Unsaved changes discarded.");
  };

  const confirmResetDemo = async () => {
    setConfirmResetOpen(false);
    setSaving(true);
    try {
      await services.settings.resetDemoData();
      const fresh = await services.settings.getSettings();
      setSaved(fresh);
      setDraft(fresh);
      setFieldErrors({});
      showToast("success", "Demo database and settings restored to initial defaults.");
    } catch {
      showToast("error", "Failed to reset demo data.");
    } finally {
      setSaving(false);
    }
  };

  const currentTabMeta =
    SETTINGS_TABS.find((t) => t.id === activeTab) ?? SETTINGS_TABS[0];

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center gap-2 text-sm text-ink-muted">
        <Loader2 className="w-4 h-4 animate-spin text-[#111111]" />
        Loading Business Settings...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl min-w-0 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-hairline pb-5">
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#111111] mb-1">
            Store Configuration
          </p>
          <h1 className="font-display font-black uppercase text-2xl sm:text-3xl text-ink">
            Business Settings
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">
            Manage store identity, contacts, shipping, payments, custom printing, and policies.
          </p>
        </div>

        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 shrink-0">
          {isDirty && (
            <button
              type="button"
              onClick={handleCancelChanges}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-surface px-4 py-2.5 text-xs font-semibold text-ink hover:border-ink transition-colors min-h-[44px]"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Cancel Changes
            </button>
          )}
          <button
            type="submit"
            form="business-settings-form"
            disabled={saving || !isDirty}
            className="inline-flex items-center justify-center min-[360px]:col-span-2 gap-2 rounded-xl bg-ink text-lime px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider hover:bg-accent hover:text-primary disabled:opacity-45 disabled:cursor-not-allowed transition-colors min-h-[44px]"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>

      {/* Unsaved Changes Banner */}
      {isDirty && (
        <div className="rounded-xl border border-[#FFD600] bg-[#FFD600]/15 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#111111]">
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangle className="w-4 h-4 text-[#111111] shrink-0" />
            You have unsaved changes. Save before leaving this page.
          </div>
          <button
            type="button"
            onClick={handleCancelChanges}
            className="font-semibold underline underline-offset-2 hover:text-[#111111]"
          >
            Discard
          </button>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 flex items-center gap-2.5 text-xs font-semibold ${
            toast.type === "success"
              ? "border-[#FFD600] bg-[#FFD600]/15 text-[#111111]"
              : "border-[#111111]/25 bg-[#111111]/5 text-[#111111]"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-[#111111] shrink-0" />
          ) : (
            <XCircle className="w-4 h-4 text-[#111111] shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Mobile Compact Category Selector */}
      <div className="lg:hidden space-y-2">
        <label
          htmlFor="settings-category-select"
          className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted"
        >
          Settings Category
        </label>
        <select
          id="settings-category-select"
          value={activeTab}
          onChange={(e) => setActiveTab(e.target.value as SettingsTabId)}
          className="w-full rounded-xl border border-hairline bg-surface px-3.5 py-3 text-sm font-semibold text-ink focus:outline-none focus:border-ink"
        >
          {SETTINGS_TABS.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label} — {t.description}
            </option>
          ))}
        </select>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Sidebar Tabs */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-6 rounded-xl border border-hairline bg-surface p-2 space-y-1">
          {SETTINGS_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                  active
                    ? "bg-ink text-white"
                    : "text-ink-muted hover:bg-canvas hover:text-ink"
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? "text-lime" : ""}`} />
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{tab.label}</p>
                  <p
                    className={`text-[10px] truncate ${
                      active ? "text-white/70" : "text-ink-muted"
                    }`}
                  >
                    {tab.description}
                  </p>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Form Workspace */}
        <form
          id="business-settings-form"
          onSubmit={handleSave}
          className="lg:col-span-9 min-w-0 space-y-6"
        >
          <div className="flex items-center justify-between gap-2 px-1">
            <div>
              <h2 className="font-display font-bold text-xl text-ink">
                {currentTabMeta.label}
              </h2>
              <p className="text-xs text-ink-muted">{currentTabMeta.description}</p>
            </div>
            {saved.updatedAt && (
              <span className="hidden sm:inline font-mono text-[10px] text-ink-muted">
                Last saved: {new Date(saved.updatedAt).toLocaleString("en-IN")}
              </span>
            )}
          </div>

          {activeTab === "general" && (
            <GeneralTab settings={draft} errors={fieldErrors} onChange={setDraft} />
          )}
          {activeTab === "contact" && (
            <ContactTab settings={draft} errors={fieldErrors} onChange={setDraft} />
          )}
          {activeTab === "social" && (
            <SocialTab settings={draft} errors={fieldErrors} onChange={setDraft} />
          )}
          {activeTab === "shipping" && (
            <ShippingTab settings={draft} errors={fieldErrors} onChange={setDraft} />
          )}
          {activeTab === "payment" && (
            <PaymentTab settings={draft} errors={fieldErrors} onChange={setDraft} />
          )}
          {activeTab === "storefront" && (
            <StorefrontTab settings={draft} errors={fieldErrors} onChange={setDraft} />
          )}
          {activeTab === "custom-printing" && (
            <CustomPrintingTab settings={draft} errors={fieldErrors} onChange={setDraft} />
          )}
          {activeTab === "notifications" && (
            <NotificationsTab settings={draft} errors={fieldErrors} onChange={setDraft} />
          )}
          {activeTab === "policies" && (
            <PoliciesTab settings={draft} errors={fieldErrors} onChange={setDraft} />
          )}
          {activeTab === "security" && (
            <SecurityTab settings={draft} errors={fieldErrors} onChange={setDraft} />
          )}
          {activeTab === "system" && (
            <SystemTab
              settings={draft}
              onRequestReset={() => setConfirmResetOpen(true)}
            />
          )}

          {/* Bottom Sticky-friendly Action Bar */}
          <div className="rounded-xl border border-hairline bg-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-ink-muted">
              {isDirty
                ? "Changes are staged locally until you click Save Changes."
                : "All settings are up to date."}
            </p>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
              {isDirty && (
                <button
                  type="button"
                  onClick={handleCancelChanges}
                  disabled={saving}
                  className="rounded-xl border border-hairline px-4 py-2.5 text-xs font-semibold text-ink hover:border-ink min-h-[44px]"
                >
                  Cancel Changes
                </button>
              )}
              <button
                type="submit"
                disabled={saving || !isDirty}
                className="inline-flex items-center justify-center min-[360px]:col-span-2 gap-2 rounded-xl bg-ink text-lime px-6 py-2.5 font-mono text-xs font-bold uppercase tracking-wider hover:bg-accent hover:text-primary disabled:opacity-45 disabled:cursor-not-allowed transition-colors min-h-[44px]"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={confirmDiscardOpen}
        title="Discard unsaved changes?"
        message="All edits you made since your last save will be reverted."
        confirmLabel="Discard Changes"
        onConfirm={confirmDiscard}
        onCancel={() => setConfirmDiscardOpen(false)}
      />

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset all demo data?"
        message="This will restore all Business Settings, demo products, orders, and coupons back to their initial seed values. This cannot be undone."
        confirmLabel="Yes, Reset Demo Data"
        danger
        onConfirm={confirmResetDemo}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}
