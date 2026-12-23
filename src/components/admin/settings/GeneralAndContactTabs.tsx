"use client";

import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { generateId, INDIAN_STATES, type StoreSettings } from "@/lib/shared";
import {
  Field,
  ImageUploadField,
  inputClass,
  SectionCard,
  ToggleRow,
} from "./SettingsUI";

interface TabProps {
  settings: StoreSettings;
  errors: Record<string, string>;
  onChange: (updater: (prev: StoreSettings) => StoreSettings) => void;
}

export function GeneralTab({ settings, errors, onChange }: TabProps) {
  const g = settings.general;
  const setG = (patch: Partial<typeof g>) =>
    onChange((prev) => ({
      ...prev,
      general: { ...prev.general, ...patch },
    }));

  return (
    <div className="space-y-6">
      <SectionCard
        title="Brand Identity"
        subtitle="Core store identity displayed across the customer website, invoices, and browser tab."
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Store Name" required error={errors["general.storeName"]}>
            <input
              value={g.storeName}
              onChange={(e) => setG({ storeName: e.target.value })}
              className={inputClass}
              placeholder="GENZ POSTERS"
            />
          </Field>
          <Field label="Business Tagline" required error={errors["general.tagline"]}>
            <input
              value={g.tagline}
              onChange={(e) => setG({ tagline: e.target.value })}
              className={inputClass}
              placeholder="Your Space. Your Vibe."
            />
          </Field>
          <Field label="Business Owner Name" required error={errors["general.ownerName"]}>
            <input
              value={g.ownerName}
              onChange={(e) => setG({ ownerName: e.target.value })}
              className={inputClass}
              placeholder="Owner full name"
            />
          </Field>
          <Field
            label="GSTIN (Optional)"
            hint="15-character Indian GST number, if registered."
            error={errors["general.gstin"]}
          >
            <input
              value={g.gstin ?? ""}
              onChange={(e) => setG({ gstin: e.target.value.toUpperCase() })}
              className={`${inputClass} font-mono uppercase`}
              placeholder="29ABCDE1234F1Z5"
              maxLength={15}
            />
          </Field>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 pt-2">
          <ImageUploadField
            label="Website Animated GIF / Business Logo"
            value={g.logoUrl}
            onChange={(logoUrl) => setG({ logoUrl })}
            hint="Animated GIF, PNG, SVG or WebP"
            aspectNote="Preserves original animation"
          />
          <ImageUploadField
            label="Favicon"
            value={g.faviconUrl}
            onChange={(faviconUrl) => setG({ faviconUrl })}
            hint="PNG or SVG"
            aspectNote="Square 64×64 px"
          />
        </div>
      </SectionCard>

      <SectionCard
        title="Studio / Business Address"
        subtitle="Used for pickup origin, invoices, and customer trust."
      >
        <Field label="Street & Building Address" required error={errors["general.businessAddress"]}>
          <input
            value={g.businessAddress}
            onChange={(e) => setG({ businessAddress: e.target.value })}
            className={inputClass}
            placeholder="42, Indiranagar 100 Feet Road"
          />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Field label="City" required error={errors["general.city"]}>
            <input
              value={g.city}
              onChange={(e) => setG({ city: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="District" required error={errors["general.district"]}>
            <input
              value={g.district}
              onChange={(e) => setG({ district: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="State" required error={errors["general.state"]}>
            <select
              value={g.state}
              onChange={(e) => setG({ state: e.target.value })}
              className={inputClass}
            >
              {INDIAN_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </Field>
          <Field label="PIN Code" required error={errors["general.pinCode"]}>
            <input
              value={g.pinCode}
              onChange={(e) => setG({ pinCode: e.target.value.replace(/\D/g, "").slice(0, 6) })}
              className={`${inputClass} font-mono`}
              inputMode="numeric"
              maxLength={6}
            />
          </Field>
        </div>
      </SectionCard>
    </div>
  );
}

export function ContactTab({ settings, errors, onChange }: TabProps) {
  const c = settings.contact;
  const setC = (patch: Partial<typeof c>) =>
    onChange((prev) => ({
      ...prev,
      contact: { ...prev.contact, ...patch },
    }));

  return (
    <div className="space-y-6">
      <SectionCard
        title="Public Customer Contact Details"
        subtitle="Automatically displayed in the footer, Contact page, product WhatsApp enquiry, and floating WhatsApp button."
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Field
            label="Primary Business Phone"
            required
            hint="Supports Indian (10-digit) or international format (+91 90000 12345)."
            error={errors["contact.primaryPhone"]}
          >
            <input
              type="tel"
              value={c.primaryPhone}
              onChange={(e) => setC({ primaryPhone: e.target.value })}
              className={`${inputClass} font-mono`}
              placeholder="+91 90000 12345"
            />
          </Field>
          <Field
            label="Alternative Phone (Optional)"
            error={errors["contact.alternativePhone"]}
          >
            <input
              type="tel"
              value={c.alternativePhone ?? ""}
              onChange={(e) => setC({ alternativePhone: e.target.value })}
              className={`${inputClass} font-mono`}
              placeholder="+91 98000 00000"
            />
          </Field>
          <Field
            label="Business WhatsApp Number"
            required
            hint="Powers the floating WhatsApp chat button & product enquiry links."
            error={errors["contact.whatsappNumber"]}
          >
            <input
              type="tel"
              value={c.whatsappNumber}
              onChange={(e) => setC({ whatsappNumber: e.target.value })}
              className={`${inputClass} font-mono`}
              placeholder="+91 90000 12345"
            />
          </Field>
          <Field
            label="Customer Support Email"
            required
            error={errors["contact.supportEmail"]}
          >
            <input
              type="email"
              value={c.supportEmail}
              onChange={(e) => setC({ supportEmail: e.target.value })}
              className={inputClass}
              placeholder="hello@genzposters.in"
            />
          </Field>
          <Field
            label="Business Operating Hours"
            required
            error={errors["contact.operatingHours"]}
          >
            <input
              value={c.operatingHours}
              onChange={(e) => setC({ operatingHours: e.target.value })}
              className={inputClass}
              placeholder="Mon–Sat, 10:00 AM – 7:00 PM IST"
            />
          </Field>
          <Field
            label="Google Maps Location URL"
            error={errors["contact.googleMapsUrl"]}
          >
            <input
              type="url"
              value={c.googleMapsUrl ?? ""}
              onChange={(e) => setC({ googleMapsUrl: e.target.value })}
              className={inputClass}
              placeholder="https://maps.google.com/?q=..."
            />
          </Field>
        </div>
      </SectionCard>

      <SectionCard
        title="Private Seller Notification Endpoints"
        subtitle="Internal only — never exposed on the public customer website."
        badge={
          <span className="rounded-full bg-[#FFD600]/20 text-[#111111] px-2.5 py-1 text-[10px] font-mono font-bold uppercase">
            Private
          </span>
        }
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Field
            label="Order Notification Email"
            required
            error={errors["contact.orderNotificationEmail"]}
          >
            <input
              type="email"
              value={c.orderNotificationEmail}
              onChange={(e) => setC({ orderNotificationEmail: e.target.value })}
              className={inputClass}
              placeholder="orders@genzposters.in"
            />
          </Field>
          <Field
            label="Seller WhatsApp Notification Number"
            required
            error={errors["contact.sellerWhatsAppNumber"]}
          >
            <input
              type="tel"
              value={c.sellerWhatsAppNumber}
              onChange={(e) => setC({ sellerWhatsAppNumber: e.target.value })}
              className={`${inputClass} font-mono`}
              placeholder="+91 90000 12345"
            />
          </Field>
        </div>
      </SectionCard>
    </div>
  );
}

export function SocialTab({ settings, errors, onChange }: TabProps) {
  const s = settings.social;

  const updatePlatform = (
    key: "instagram" | "facebook" | "youtube",
    patch: Partial<{ url: string; enabled: boolean }>
  ) => {
    onChange((prev) => ({
      ...prev,
      social: {
        ...prev.social,
        [key]: { ...prev.social[key], ...patch },
      },
    }));
  };

  const addOtherLink = () => {
    onChange((prev) => ({
      ...prev,
      social: {
        ...prev.social,
        otherLinks: [
          ...prev.social.otherLinks,
          { id: generateId("soc"), label: "X / Twitter", url: "", enabled: true },
        ],
      },
    }));
  };

  return (
    <SectionCard
      title="Social Media Channels"
      subtitle="Social icons on the storefront are automatically hidden when disabled or when their URL is empty."
    >
      <div className="space-y-4">
        {(
          [
            { key: "instagram", title: "Instagram Profile", placeholder: "https://www.instagram.com/_genz_posters_/" },
            { key: "facebook", title: "Facebook Page", placeholder: "https://www.facebook.com/genzposters" },
            { key: "youtube", title: "YouTube Channel", placeholder: "https://www.youtube.com/@genzposters" },
          ] as const
        ).map((item) => {
          const val = s[item.key];
          return (
            <div
              key={item.key}
              className="rounded-xl border border-hairline bg-canvas/50 p-4 space-y-3"
            >
              <ToggleRow
                label={item.title}
                description={val.enabled ? "Visible on storefront when URL is set" : "Hidden on storefront"}
                checked={val.enabled}
                onChange={(enabled) => updatePlatform(item.key, { enabled })}
              />
              <Field
                label={`${item.title} URL`}
                error={errors[`social.${item.key}.url`]}
              >
                <input
                  type="url"
                  value={val.url}
                  onChange={(e) => updatePlatform(item.key, { url: e.target.value })}
                  className={inputClass}
                  placeholder={item.placeholder}
                />
              </Field>
            </div>
          );
        })}

        <div className="pt-2 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-bold text-sm text-ink">Other Social Links</h3>
              <p className="text-xs text-ink-muted">Add Pinterest, Discord, X, or Threads links.</p>
            </div>
            <button
              type="button"
              onClick={addOtherLink}
              className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3 py-2 text-xs font-semibold hover:border-ink min-h-[38px]"
            >
              <Plus className="w-3.5 h-3.5" /> Add Social Link
            </button>
          </div>

          {s.otherLinks.map((link, idx) => (
            <div
              key={link.id}
              className="rounded-xl border border-hairline bg-canvas/50 p-3.5 space-y-3"
            >
              <div className="grid sm:grid-cols-2 gap-3">
                <Field
                  label="Platform Name"
                  error={errors[`social.otherLinks.${idx}.label`]}
                >
                  <input
                    value={link.label}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        social: {
                          ...prev.social,
                          otherLinks: prev.social.otherLinks.map((l) =>
                            l.id === link.id ? { ...l, label: e.target.value } : l
                          ),
                        },
                      }))
                    }
                    className={inputClass}
                  />
                </Field>
                <Field
                  label="Profile URL"
                  error={errors[`social.otherLinks.${idx}.url`]}
                >
                  <input
                    type="url"
                    value={link.url}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        social: {
                          ...prev.social,
                          otherLinks: prev.social.otherLinks.map((l) =>
                            l.id === link.id ? { ...l, url: e.target.value } : l
                          ),
                        },
                      }))
                    }
                    className={inputClass}
                    placeholder="https://..."
                  />
                </Field>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={link.enabled}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        social: {
                          ...prev.social,
                          otherLinks: prev.social.otherLinks.map((l) =>
                            l.id === link.id ? { ...l, enabled: e.target.checked } : l
                          ),
                        },
                      }))
                    }
                    className="accent-vermilion h-4 w-4"
                  />
                  Show on storefront
                </label>
                <button
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      social: {
                        ...prev.social,
                        otherLinks: prev.social.otherLinks.filter((l) => l.id !== link.id),
                      },
                    }))
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#111111] hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </SectionCard>
  );
}
