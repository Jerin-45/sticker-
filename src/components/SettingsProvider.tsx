"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getServices } from "@/lib/firebase";
import { DEMO_SETTINGS, toPublicStoreSettings, type PublicStoreSettings } from "@/lib/shared";

interface SettingsContextValue {
  settings: PublicStoreSettings;
  refreshSettings: () => Promise<void>;
}

const DEFAULT_PUBLIC = toPublicStoreSettings(DEMO_SETTINGS);

const SettingsContext = createContext<SettingsContextValue>({
  settings: DEFAULT_PUBLIC,
  refreshSettings: async () => {},
});

export function SettingsProvider({
  initialSettings,
  children,
}: {
  initialSettings?: PublicStoreSettings;
  children: React.ReactNode;
}) {
  const [settings, setSettings] = useState<PublicStoreSettings>(
    initialSettings ?? DEFAULT_PUBLIC
  );

  const refreshSettings = useCallback(async () => {
    try {
      const next = await getServices().settings.getPublicSettings();
      setSettings(next);
    } catch {
      // keep current settings
    }
  }, []);

  useEffect(() => {
    refreshSettings();
    const onFocus = () => {
      refreshSettings();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refreshSettings]);

  // Apply custom favicon if configured
  useEffect(() => {
    const favicon = settings.general.faviconUrl;
    if (!favicon) return;
    let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = favicon;
  }, [settings.general.faviconUrl]);

  return (
    <SettingsContext.Provider value={{ settings, refreshSettings }}>
      {settings.storefront.maintenanceMode ? (
        <div className="min-h-screen flex items-center justify-center bg-background text-primary px-4">
          <div className="max-w-md w-full rounded-2xl border border-secondary bg-surface p-8 text-center space-y-4 shadow-subtle">
            <p className="text-xs font-mono uppercase tracking-widest text-accent font-semibold">
              {settings.general.storeName}
            </p>
            <h1 className="font-display font-bold text-2xl text-primary">
              Studio Maintenance in Progress
            </h1>
            <p className="text-sm text-muted leading-relaxed">
              We&apos;re updating our catalog and print studio. Please check back shortly or reach
              us at{" "}
              <a
                href={`mailto:${settings.contact.supportEmail}`}
                className="text-accent underline underline-offset-2"
              >
                {settings.contact.supportEmail}
              </a>
              .
            </p>
          </div>
        </div>
      ) : (
        children
      )}
    </SettingsContext.Provider>
  );
}

export function useStoreSettings(): PublicStoreSettings {
  return useContext(SettingsContext).settings;
}
