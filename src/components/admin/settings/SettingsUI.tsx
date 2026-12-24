"use client";

import React, { useRef, useState } from "react";
import { uploadMediaAsset } from "@/lib/firebase";
import {
  AlertTriangle,
  Bell,
  Building2,
  CreditCard,
  FileText,
  Palette,
  Phone,
  Printer,
  Server,
  Share2,
  Shield,
  Trash2,
  Truck,
  Upload,
  X,
} from "lucide-react";

export type SettingsTabId =
  | "general"
  | "contact"
  | "social"
  | "shipping"
  | "payment"
  | "storefront"
  | "custom-printing"
  | "notifications"
  | "policies"
  | "security"
  | "system";

export const SETTINGS_TABS: Array<{
  id: SettingsTabId;
  label: string;
  shortLabel: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "general", label: "General", shortLabel: "General", description: "Brand identity & address", icon: Building2 },
  { id: "contact", label: "Contact", shortLabel: "Contact", description: "Phones, WhatsApp & emails", icon: Phone },
  { id: "social", label: "Social Media", shortLabel: "Social", description: "Instagram, YouTube & links", icon: Share2 },
  { id: "shipping", label: "Shipping", shortLabel: "Shipping", description: "Rates, free threshold & COD", icon: Truck },
  { id: "payment", label: "Payment", shortLabel: "Payment", description: "UPI, GPay QR & verification", icon: CreditCard },
  { id: "storefront", label: "Storefront", shortLabel: "Storefront", description: "Hero, ribbon & maintenance", icon: Palette },
  { id: "custom-printing", label: "Custom Printing", shortLabel: "Printing", description: "Sizes, DPI, finishes & limits", icon: Printer },
  { id: "notifications", label: "Notifications", shortLabel: "Alerts", description: "Customer & seller alerts", icon: Bell },
  { id: "policies", label: "Policies", shortLabel: "Policies", description: "Privacy, terms & returns", icon: FileText },
  { id: "security", label: "Security", shortLabel: "Security", description: "Admin account & sessions", icon: Shield },
  { id: "system", label: "System", shortLabel: "System", description: "Cloud status & danger zone", icon: Server },
];

export const inputClass =
  "w-full min-w-0 rounded-lg border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:border-ink transition-colors";

export function Field({
  label,
  hint,
  error,
  required,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5 min-w-0">
      <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">
        {label}
        {required && <span className="text-[#111111] ml-1">*</span>}
      </label>
      {children}
      {error ? (
        <p className="text-xs font-medium text-[#111111]">{error}</p>
      ) : hint ? (
        <p className="text-xs text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function SectionCard({
  title,
  subtitle,
  badge,
  children,
}: {
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-hairline bg-surface p-4 sm:p-6 space-y-5 min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-hairline pb-3.5">
        <div className="min-w-0">
          <h2 className="font-display font-bold text-lg text-ink">{title}</h2>
          {subtitle && <p className="text-xs text-ink-muted mt-0.5">{subtitle}</p>}
        </div>
        {badge}
      </div>
      {children}
    </section>
  );
}

export function ToggleRow({
  label,
  description,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label
      className={`flex items-start justify-between gap-4 rounded-lg border border-hairline bg-canvas/60 p-3.5 cursor-pointer ${
        disabled ? "opacity-60 cursor-not-allowed" : "hover:border-ink/40"
      }`}
    >
      <div className="min-w-0">
        <p className="text-sm font-semibold text-ink">{label}</p>
        {description && <p className="text-xs text-ink-muted mt-0.5">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
          checked ? "bg-vermilion" : "bg-neutral-300"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </label>
  );
}

export function ImageUploadField({
  label,
  hint,
  value,
  onChange,
  accept = "image/png,image/jpeg,image/webp,image/svg+xml,image/gif",
  aspectNote,
}: {
  label: string;
  hint?: string;
  value?: string;
  onChange: (dataUrl: string) => void;
  accept?: string;
  aspectNote?: string;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      window.alert("Please choose an image under 5 MB for settings assets.");
      return;
    }
    setUploading(true);
    try {
      const uploaded = await uploadMediaAsset(file, "genz-posters/settings");
      onChange(uploaded.url);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "Unable to upload image.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-2 min-w-0">
      <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">
        {label}
      </label>
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-lg border border-hairline bg-canvas p-3">
        <div className="h-20 w-20 shrink-0 rounded-lg border border-hairline bg-surface flex items-center justify-center overflow-hidden">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt={label} className="h-full w-full object-contain p-1" />
          ) : (
            <span className="text-[11px] font-mono text-ink-muted text-center px-1">No Image</span>
          )}
        </div>
        <div className="flex-1 min-w-0 space-y-2">
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            onChange={handleFile}
            className="hidden"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-ink text-white px-3 py-2 text-xs font-semibold hover:bg-vermilion disabled:opacity-60 transition-colors min-h-[38px]"
            >
              <Upload className="w-3.5 h-3.5" />
              {uploading ? "Uploading..." : value ? "Replace Image" : "Upload Image"}
            </button>
            {value && (
              <button
                type="button"
                onClick={() => onChange("")}
                className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface px-3 py-2 text-xs font-medium text-ink-muted hover:text-[#111111] hover:border-[#111111]/25 transition-colors min-h-[38px]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            )}
          </div>
          {(hint || aspectNote) && (
            <p className="text-xs text-ink-muted">
              {[hint, aspectNote].filter(Boolean).join(" · ")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  danger,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-xl border border-hairline bg-surface p-6 space-y-4 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${
                danger ? "bg-[#111111]/5 text-[#111111]" : "bg-[#FFD600]/20 text-[#111111]"
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h3 className="font-display font-bold text-lg text-ink">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1 text-ink-muted hover:text-ink"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-sm text-ink-muted leading-relaxed">{message}</p>
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-hairline px-4 py-2.5 text-xs font-semibold text-ink hover:bg-canvas min-h-[42px]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-lg px-4 py-2.5 text-xs font-semibold text-white min-h-[42px] ${
              danger ? "bg-[#111111]/5 hover:bg-[#111111]/5" : "bg-ink hover:bg-vermilion"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
