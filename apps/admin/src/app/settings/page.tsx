"use client";

import React, { useEffect, useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import { getServices, isCloudinaryConfigured, isFirebaseConfigured } from "@genz/firebase";
import { DEMO_SETTINGS, type StoreSettings } from "@genz/shared";

export default function AdminSettingsPage() {
  const services = getServices();
  const [settings, setSettings] = useState<StoreSettings>(DEMO_SETTINGS);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    services.settings.getSettings().then(setSettings);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated = await services.settings.updateSettings(settings);
    setSettings(updated);
    setSavedMsg("Settings saved.");
    window.setTimeout(() => setSavedMsg(null), 2500);
  };

  const handleResetDemo = async () => {
    if (!window.confirm("Reset all demo products, orders, and coupons back to defaults?")) return;
    await services.settings.resetDemoData();
    const fresh = await services.settings.getSettings();
    setSettings(fresh);
    setSavedMsg("Demo database restored to initial seed.");
  };

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-vermilion mb-1">
          Configuration
        </p>
        <h1 className="font-display font-black uppercase text-3xl">Store &amp; Cloud Settings</h1>
      </div>

      {/* Integration Status */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="border border-hairline bg-surface p-4">
          <p className="font-mono text-[10px] uppercase text-ink-muted">Data Provider</p>
          <p className="font-display font-bold text-lg mt-1">
            {services.mode === "mock" ? "Local Mock DB" : "Firebase Firestore"}
          </p>
        </div>
        <div className="border border-hairline bg-surface p-4">
          <p className="font-mono text-[10px] uppercase text-ink-muted">Firebase Keys</p>
          <p className="font-display font-bold text-lg mt-1">
            {isFirebaseConfigured() ? "Configured" : "Not Set (Demo)"}
          </p>
        </div>
        <div className="border border-hairline bg-surface p-4">
          <p className="font-mono text-[10px] uppercase text-ink-muted">Cloudinary</p>
          <p className="font-display font-bold text-lg mt-1">
            {isCloudinaryConfigured() ? "Connected" : "Local Preview"}
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="border border-hairline bg-surface p-6 space-y-4">
        <h2 className="font-display font-bold uppercase text-lg border-b border-hairline pb-3">
          Storefront Parameters
        </h2>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-mono text-[10px] uppercase text-ink-muted mb-1">
              Store Name
            </label>
            <input
              value={settings.storeName}
              onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
              className="w-full border border-hairline bg-canvas px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase text-ink-muted mb-1">
              Support Email
            </label>
            <input
              value={settings.supportEmail}
              onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
              className="w-full border border-hairline bg-canvas px-3 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block font-mono text-[10px] uppercase text-ink-muted mb-1">
            Announcement Ribbon
          </label>
          <input
            value={settings.announcementText}
            onChange={(e) => setSettings({ ...settings, announcementText: e.target.value })}
            className="w-full border border-hairline bg-canvas px-3 py-2.5 font-mono text-xs"
          />
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block font-mono text-[10px] uppercase text-ink-muted mb-1">
              Free Shipping (₹)
            </label>
            <input
              type="number"
              value={settings.freeShippingThreshold}
              onChange={(e) =>
                setSettings({ ...settings, freeShippingThreshold: Number(e.target.value) })
              }
              className="w-full border border-hairline bg-canvas px-3 py-2.5 font-mono text-sm"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase text-ink-muted mb-1">
              Standard Shipping (₹)
            </label>
            <input
              type="number"
              value={settings.standardShippingFee}
              onChange={(e) =>
                setSettings({ ...settings, standardShippingFee: Number(e.target.value) })
              }
              className="w-full border border-hairline bg-canvas px-3 py-2.5 font-mono text-sm"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase text-ink-muted mb-1">
              COD Fee (₹)
            </label>
            <input
              type="number"
              value={settings.codFee}
              onChange={(e) => setSettings({ ...settings, codFee: Number(e.target.value) })}
              className="w-full border border-hairline bg-canvas px-3 py-2.5 font-mono text-sm"
            />
          </div>
        </div>

        {savedMsg && <p className="text-xs font-semibold text-emerald-700">{savedMsg}</p>}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 bg-ink text-lime px-6 py-3 font-mono text-xs font-bold uppercase tracking-widest hover:bg-vermilion hover:text-white transition-colors"
          >
            <Save className="w-4 h-4" /> Save Settings
          </button>

          {services.mode === "mock" && (
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-2 border border-hairline px-4 py-3 font-mono text-xs uppercase hover:border-vermilion hover:text-vermilion transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
