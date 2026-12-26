"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, BellOff, CheckCircle2, Plus, RefreshCw, Trash2 } from "lucide-react";
import {
  formatShortDate,
  generateId,
  type NotificationEventKey,
  type StoreSettings,
  type WhatsAppNotificationLog,
} from "@/lib/shared";
import { Field, inputClass, SectionCard, ToggleRow } from "./SettingsUI";

interface TabProps {
  settings: StoreSettings;
  errors: Record<string, string>;
  onChange: (updater: (prev: StoreSettings) => StoreSettings) => void;
}

export function CustomPrintingTab({ settings, errors, onChange }: TabProps) {
  const cp = settings.customPrinting;
  const [newMaterial, setNewMaterial] = useState("");
  const setCp = (patch: Partial<typeof cp>) =>
    onChange((prev) => ({
      ...prev,
      customPrinting: { ...prev.customPrinting, ...patch },
    }));

  const addMaterial = () => {
    const trimmed = newMaterial.trim();
    if (!trimmed) return;
    if (cp.paperMaterials.includes(trimmed)) return;
    setCp({ paperMaterials: [...cp.paperMaterials, trimmed] });
    setNewMaterial("");
  };

  return (
    <div className="space-y-6">
      <SectionCard
        title="Custom Poster Sizes & Pricing"
        subtitle="Connected directly to /customize (A4/A5) and /build-pack (A5, A4, A3, 13×19). Enable sizes and set base prices."
      >
        <div className="grid sm:grid-cols-2 gap-3">
          {(["A5", "A4", "A3", "13x19"] as const).map((sizeId) => {
            const existing = cp.posterSizes.find((p) => p.id === sizeId);
            const fallbackMap: Record<
              "A5" | "A4" | "A3" | "13x19",
              { label: string; widthMm: number; heightMm: number; price: number; note: string }
            > = {
              A5: { label: "A5", widthMm: 148, heightMm: 210, price: 129, note: "148 × 210 mm · Desk & collage" },
              A4: { label: "A4", widthMm: 210, heightMm: 297, price: 179, note: "210 × 297 mm · Standard wall" },
              A3: { label: "A3", widthMm: 297, heightMm: 420, price: 299, note: "297 × 420 mm · Statement print" },
              "13x19": { label: "13×19", widthMm: 330, heightMm: 483, price: 399, note: "330 × 483 mm · XL Collector" },
            };
            const sz = existing ?? {
              id: sizeId,
              ...fallbackMap[sizeId],
              enabled: true,
            };
            const upsertSize = (patch: Partial<typeof sz>) => {
              const has = cp.posterSizes.some((p) => p.id === sizeId);
              const nextSizes = has
                ? cp.posterSizes.map((p) => (p.id === sizeId ? { ...p, ...patch } : p))
                : [...cp.posterSizes, { ...sz, ...patch }];
              setCp({ posterSizes: nextSizes });
            };
            return (
              <div
                key={sz.id}
                className="rounded-xl border border-hairline bg-canvas/60 p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-display font-bold text-sm text-ink">{sz.label}</p>
                    <p className="text-[11px] font-mono text-ink-muted">
                      {sz.widthMm} × {sz.heightMm} mm
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sz.enabled}
                      onChange={(e) => upsertSize({ enabled: e.target.checked })}
                      className="accent-vermilion h-4 w-4"
                    />
                    Active
                  </label>
                </div>
                <Field label="Base Price (₹)">
                  <input
                    type="number"
                    min={1}
                    value={sz.price}
                    onChange={(e) =>
                      upsertSize({ price: Math.max(1, Number(e.target.value)) })
                    }
                    className={`${inputClass} font-mono`}
                  />
                </Field>
              </div>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard
        title="Custom Sticker Sizes & Pricing"
        subtitle="Connected directly to /customize/sticker."
      >
        <div className="grid sm:grid-cols-2 gap-3">
          {cp.stickerSizes.map((sz) => (
            <div
              key={sz.id}
              className="rounded-xl border border-hairline bg-canvas/60 p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-display font-bold text-sm text-ink">{sz.label}</p>
                  <p className="text-[11px] font-mono text-ink-muted">{sz.note}</p>
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sz.enabled}
                    onChange={(e) =>
                      setCp({
                        stickerSizes: cp.stickerSizes.map((s) =>
                          s.id === sz.id ? { ...s, enabled: e.target.checked } : s
                        ),
                      })
                    }
                    className="accent-vermilion h-4 w-4"
                  />
                  Active
                </label>
              </div>
              <Field label="Base Unit Price (₹)">
                <input
                  type="number"
                  min={1}
                  value={sz.baseUnitPrice}
                  onChange={(e) =>
                    setCp({
                      stickerSizes: cp.stickerSizes.map((s) =>
                        s.id === sz.id
                          ? { ...s, baseUnitPrice: Math.max(1, Number(e.target.value)) }
                          : s
                      ),
                    })
                  }
                  className={`${inputClass} font-mono`}
                />
              </Field>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="Orientations, Finishes, Materials & Frames"
        subtitle="Configure available print options and finish surcharges."
      >
        <div className="grid sm:grid-cols-2 gap-3">
          <ToggleRow
            label="Allow Portrait Orientation"
            checked={cp.allowPortrait}
            onChange={(allowPortrait) => setCp({ allowPortrait })}
          />
          <ToggleRow
            label="Allow Landscape Orientation"
            checked={cp.allowLandscape}
            onChange={(allowLandscape) => setCp({ allowLandscape })}
          />
          <ToggleRow
            label="Enable Matte Finish"
            checked={cp.enableMatteFinish}
            onChange={(enableMatteFinish) => setCp({ enableMatteFinish })}
          />
          <ToggleRow
            label="Enable Glossy Finish"
            checked={cp.enableGlossyFinish}
            onChange={(enableGlossyFinish) => setCp({ enableGlossyFinish })}
          />
        </div>
        {(errors["customPrinting.allowPortrait"] || errors["customPrinting.enableMatteFinish"]) && (
          <p className="text-xs text-[#111111] font-medium">
            {errors["customPrinting.allowPortrait"] || errors["customPrinting.enableMatteFinish"]}
          </p>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Matte Finish Surcharge (₹)">
            <input
              type="number"
              min={0}
              value={cp.matteSurcharge}
              onChange={(e) => setCp({ matteSurcharge: Math.max(0, Number(e.target.value)) })}
              className={`${inputClass} font-mono`}
            />
          </Field>
          <Field label="Glossy Finish Surcharge (₹)">
            <input
              type="number"
              min={0}
              value={cp.glossySurcharge}
              onChange={(e) => setCp({ glossySurcharge: Math.max(0, Number(e.target.value)) })}
              className={`${inputClass} font-mono`}
            />
          </Field>
        </div>

        <div className="space-y-2">
          <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">
            Paper &amp; Vinyl Materials
          </label>
          <div className="flex flex-wrap gap-2">
            {cp.paperMaterials.map((mat) => (
              <span
                key={mat}
                className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-canvas px-3 py-1 text-xs"
              >
                {mat}
                <button
                  type="button"
                  onClick={() =>
                    setCp({ paperMaterials: cp.paperMaterials.filter((m) => m !== mat) })
                  }
                  className="text-ink-muted hover:text-[#111111]"
                  aria-label={`Remove ${mat}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={newMaterial}
              onChange={(e) => setNewMaterial(e.target.value)}
              placeholder="Add paper or vinyl material..."
              className={inputClass}
            />
            <button
              type="button"
              onClick={addMaterial}
              className="inline-flex items-center gap-1 rounded-lg bg-ink text-white px-3.5 py-2 text-xs font-semibold shrink-0 hover:bg-accent hover:text-ink"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
        </div>

        {/* Sheet Types */}
        <div className="space-y-2 pt-2 border-t border-hairline">
          <div className="flex items-center justify-between">
            <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">
              Sheet Types
            </label>
            <button
              type="button"
              onClick={() =>
                setCp({
                  sheetTypes: [
                    ...(cp.sheetTypes ?? []),
                    { id: generateId("sht"), label: "New Sheet Type", surcharge: 0, enabled: true },
                  ],
                })
              }
              className="text-xs font-semibold text-ink underline hover:no-underline"
            >
              + Add Sheet Type
            </button>
          </div>
          <div className="space-y-2">
            {(cp.sheetTypes ?? []).map((sht) => (
              <div
                key={sht.id}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-lg border border-hairline bg-canvas/50 p-2.5"
              >
                <input
                  value={sht.label}
                  onChange={(e) =>
                    setCp({
                      sheetTypes: (cp.sheetTypes ?? []).map((s) =>
                        s.id === sht.id ? { ...s, label: e.target.value } : s
                      ),
                    })
                  }
                  className={`${inputClass} sm:col-span-6`}
                />
                <input
                  type="number"
                  min={0}
                  value={sht.surcharge}
                  onChange={(e) =>
                    setCp({
                      sheetTypes: (cp.sheetTypes ?? []).map((s) =>
                        s.id === sht.id
                          ? { ...s, surcharge: Math.max(0, Number(e.target.value)) }
                          : s
                      ),
                    })
                  }
                  className={`${inputClass} font-mono sm:col-span-3`}
                />
                <div className="sm:col-span-3 flex items-center justify-between gap-2 px-1">
                  <label className="inline-flex items-center gap-1.5 text-xs">
                    <input
                      type="checkbox"
                      checked={sht.enabled}
                      onChange={(e) =>
                        setCp({
                          sheetTypes: (cp.sheetTypes ?? []).map((s) =>
                            s.id === sht.id ? { ...s, enabled: e.target.checked } : s
                          ),
                        })
                      }
                      className="accent-vermilion h-4 w-4"
                    />
                    Active
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setCp({
                        sheetTypes: (cp.sheetTypes ?? []).filter((s) => s.id !== sht.id),
                      })
                    }
                    className="text-ink-muted hover:text-[#111111] p-1"
                    aria-label="Delete sheet type"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* GSM Options */}
        <div className="space-y-2 pt-2 border-t border-hairline">
          <div className="flex items-center justify-between">
            <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">
              Paper GSM Values
            </label>
            <button
              type="button"
              onClick={() =>
                setCp({
                  gsmOptions: [
                    ...(cp.gsmOptions ?? []),
                    { id: generateId("gsm"), label: "300 GSM", gsm: 300, surcharge: 0, enabled: true },
                  ],
                })
              }
              className="text-xs font-semibold text-ink underline hover:no-underline"
            >
              + Add GSM Option
            </button>
          </div>
          <div className="space-y-2">
            {(cp.gsmOptions ?? []).map((g) => (
              <div
                key={g.id}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-lg border border-hairline bg-canvas/50 p-2.5"
              >
                <input
                  value={g.label}
                  onChange={(e) =>
                    setCp({
                      gsmOptions: (cp.gsmOptions ?? []).map((opt) =>
                        opt.id === g.id ? { ...opt, label: e.target.value } : opt
                      ),
                    })
                  }
                  className={`${inputClass} sm:col-span-4`}
                />
                <input
                  type="number"
                  min={100}
                  max={600}
                  value={g.gsm}
                  onChange={(e) =>
                    setCp({
                      gsmOptions: (cp.gsmOptions ?? []).map((opt) =>
                        opt.id === g.id ? { ...opt, gsm: Math.max(100, Number(e.target.value)) } : opt
                      ),
                    })
                  }
                  className={`${inputClass} font-mono sm:col-span-2`}
                  placeholder="GSM"
                />
                <input
                  type="number"
                  min={0}
                  value={g.surcharge}
                  onChange={(e) =>
                    setCp({
                      gsmOptions: (cp.gsmOptions ?? []).map((opt) =>
                        opt.id === g.id
                          ? { ...opt, surcharge: Math.max(0, Number(e.target.value)) }
                          : opt
                      ),
                    })
                  }
                  className={`${inputClass} font-mono sm:col-span-3`}
                />
                <div className="sm:col-span-3 flex items-center justify-between gap-2 px-1">
                  <label className="inline-flex items-center gap-1.5 text-xs">
                    <input
                      type="checkbox"
                      checked={g.enabled}
                      onChange={(e) =>
                        setCp({
                          gsmOptions: (cp.gsmOptions ?? []).map((opt) =>
                            opt.id === g.id ? { ...opt, enabled: e.target.checked } : opt
                          ),
                        })
                      }
                      className="accent-vermilion h-4 w-4"
                    />
                    Active
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setCp({
                        gsmOptions: (cp.gsmOptions ?? []).filter((opt) => opt.id !== g.id),
                      })
                    }
                    className="text-ink-muted hover:text-[#111111] p-1"
                    aria-label="Delete GSM option"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-hairline">
          <div className="flex items-center justify-between">
            <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">
              Frame Options
            </label>
            <button
              type="button"
              onClick={() =>
                setCp({
                  frameOptions: [
                    ...cp.frameOptions,
                    { id: generateId("frm"), label: "New Frame", surcharge: 299, enabled: true },
                  ],
                })
              }
              className="text-xs font-semibold text-[#111111] hover:underline"
            >
              + Add Frame Option
            </button>
          </div>
          <div className="space-y-2">
            {cp.frameOptions.map((frm) => (
              <div
                key={frm.id}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-lg border border-hairline bg-canvas/50 p-2.5"
              >
                <input
                  value={frm.label}
                  onChange={(e) =>
                    setCp({
                      frameOptions: cp.frameOptions.map((f) =>
                        f.id === frm.id ? { ...f, label: e.target.value } : f
                      ),
                    })
                  }
                  className={`${inputClass} sm:col-span-6`}
                />
                <input
                  type="number"
                  min={0}
                  value={frm.surcharge}
                  onChange={(e) =>
                    setCp({
                      frameOptions: cp.frameOptions.map((f) =>
                        f.id === frm.id
                          ? { ...f, surcharge: Math.max(0, Number(e.target.value)) }
                          : f
                      ),
                    })
                  }
                  className={`${inputClass} font-mono sm:col-span-3`}
                />
                <div className="sm:col-span-3 flex items-center justify-between gap-2 px-1">
                  <label className="inline-flex items-center gap-1.5 text-xs">
                    <input
                      type="checkbox"
                      checked={frm.enabled}
                      onChange={(e) =>
                        setCp({
                          frameOptions: cp.frameOptions.map((f) =>
                            f.id === frm.id ? { ...f, enabled: e.target.checked } : f
                          ),
                        })
                      }
                      className="accent-vermilion h-4 w-4"
                    />
                    Active
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setCp({ frameOptions: cp.frameOptions.filter((f) => f.id !== frm.id) })
                    }
                    className="text-ink-muted hover:text-[#111111] p-1"
                    aria-label="Delete frame option"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="Quality Thresholds, Upload Limits & Approval"
        subtitle="Original customer image quality is always preserved. Never artificially upscaled."
      >
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Field label="Min Poster Qty" error={errors["customPrinting.minOrderQuantityPoster"]}>
            <input
              type="number"
              min={1}
              value={cp.minOrderQuantityPoster}
              onChange={(e) =>
                setCp({ minOrderQuantityPoster: Math.max(1, Number(e.target.value)) })
              }
              className={`${inputClass} font-mono`}
            />
          </Field>
          <Field label="Min Sticker Qty" error={errors["customPrinting.minOrderQuantitySticker"]}>
            <input
              type="number"
              min={1}
              value={cp.minOrderQuantitySticker}
              onChange={(e) =>
                setCp({ minOrderQuantitySticker: Math.max(1, Number(e.target.value)) })
              }
              className={`${inputClass} font-mono`}
            />
          </Field>
          <Field label="Max Upload Size (MB)" error={errors["customPrinting.maxUploadSizeMb"]}>
            <input
              type="number"
              min={1}
              max={100}
              value={cp.maxUploadSizeMb}
              onChange={(e) => setCp({ maxUploadSizeMb: Math.max(1, Number(e.target.value)) })}
              className={`${inputClass} font-mono`}
            />
          </Field>
          <Field
            label="Recommended Print DPI"
            error={errors["customPrinting.recommendedPrintDpi"]}
          >
            <input
              type="number"
              min={150}
              max={600}
              value={cp.recommendedPrintDpi}
              onChange={(e) =>
                setCp({ recommendedPrintDpi: Math.max(150, Number(e.target.value)) })
              }
              className={`${inputClass} font-mono`}
            />
          </Field>
          <Field
            label="Minimum Accepted DPI"
            error={errors["customPrinting.minAcceptedPrintDpi"]}
          >
            <input
              type="number"
              min={72}
              max={300}
              value={cp.minAcceptedPrintDpi}
              onChange={(e) =>
                setCp({ minAcceptedPrintDpi: Math.max(72, Number(e.target.value)) })
              }
              className={`${inputClass} font-mono`}
            />
          </Field>
        </div>

        <ToggleRow
          label="Require Admin Approval Before Custom Payment"
          description="Custom requests enter Pending Review so you can verify DPI & pricing before sending a payment link."
          checked={cp.requireCustomApproval}
          onChange={(requireCustomApproval) => setCp({ requireCustomApproval })}
        />
      </SectionCard>
    </div>
  );
}

const NOTIFICATION_LABELS: Array<{
  key: NotificationEventKey;
  title: string;
  desc: string;
}> = [
  { key: "newOrder", title: "New Order Placed", desc: "Triggered when a customer submits an order." },
  { key: "newCustomRequest", title: "New Custom Request", desc: "Triggered when custom poster/sticker artwork is submitted." },
  { key: "customRequestApproved", title: "Custom Request Approved", desc: "Sends approved pricing & payment link." },
  { key: "customRequestRejected", title: "Custom Request Rejected", desc: "Notifies customer with rejection or revision reason." },
  { key: "paymentSubmitted", title: "Payment Screenshot Submitted", desc: "Alerts seller to verify UTR / screenshot manually." },
  { key: "paymentConfirmed", title: "Payment Confirmed", desc: "Confirms payment verification and print queue entry." },
  { key: "orderShipped", title: "Order Shipped", desc: "Shares courier & tracking number when dispatched." },
  { key: "orderDelivered", title: "Order Delivered", desc: "Confirms successful doorstep delivery." },
];

export function NotificationsTab({ settings, errors, onChange }: TabProps) {
  const n = settings.notifications;
  const [cloudConnected, setCloudConnected] = useState(false);
  const [logs, setLogs] = useState<WhatsAppNotificationLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [retryFeedback, setRetryFeedback] = useState<string | null>(null);

  const loadLogs = async () => {
    setLoadingLogs(true);
    try {
      const res = await fetch("/api/admin/notifications", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          cloudApiConfigured?: boolean;
          logs?: WhatsAppNotificationLog[];
        };
        setCloudConnected(Boolean(data.cloudApiConfigured));
        setLogs(data.logs ?? []);
      }
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const setN = (patch: Partial<typeof n>) =>
    onChange((prev) => ({
      ...prev,
      notifications: { ...prev.notifications, ...patch },
    }));

  const toggleEvent = (
    key: NotificationEventKey,
    target: "customer" | "seller",
    value: boolean
  ) => {
    onChange((prev) => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        events: {
          ...prev.notifications.events,
          [key]: {
            ...prev.notifications.events[key],
            [target]: value,
          },
        },
      },
    }));
  };

  return (
    <div className="space-y-6">
      <div
        className={`rounded-xl border p-4 flex items-start gap-3 ${
          cloudConnected
            ? "border-[#FFD600] bg-[#FFD600]/15 text-[#111111]"
            : "border-[#FFD600] bg-[#FFD600]/15 text-[#111111]"
        }`}
      >
        {cloudConnected ? (
          <CheckCircle2 className="w-5 h-5 text-[#111111] shrink-0 mt-0.5" />
        ) : (
          <BellOff className="w-5 h-5 text-[#111111] shrink-0 mt-0.5" />
        )}
        <div className="text-xs space-y-1">
          <p className="font-semibold">
            {cloudConnected
              ? "Meta WhatsApp Business Cloud API Connected"
              : "WhatsApp Business Cloud API Not Configured — Manual Deep-Link Mode"}
          </p>
          <p>
            {cloudConnected
              ? "Server-side transactional WhatsApp notifications are active using your configured Meta Cloud API credentials."
              : "Automatic notifications are unavailable until WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID are set server-side. Use the Send WhatsApp button in Admin → Orders for manual wa.me dispatch."}
          </p>
        </div>
      </div>

      <SectionCard
        title="WhatsApp Notification Configuration"
        subtitle="Enable or disable WhatsApp updates and set your Business WhatsApp sender number."
        badge={
          <span
            className={`rounded-full px-2.5 py-1 text-[10px] font-mono uppercase ${
              cloudConnected
                ? "bg-[#FFD600] text-[#111111]"
                : "bg-neutral-100 border border-hairline text-ink-muted"
            }`}
          >
            {cloudConnected ? "Cloud API Connected" : "Not Configured"}
          </span>
        }
      >
        <ToggleRow
          label="Enable WhatsApp Order Notifications"
          description="Master toggle for transactional customer and seller WhatsApp notifications."
          checked={n.enabled}
          onChange={(enabled) => setN({ enabled })}
        />
        <Field
          label="Business WhatsApp Number"
          required
          error={errors["notifications.businessWhatsAppNumber"]}
          hint="Include country code, e.g. +91 90000 12345"
        >
          <input
            type="tel"
            value={n.businessWhatsAppNumber}
            onChange={(e) => setN({ businessWhatsAppNumber: e.target.value })}
            className={`${inputClass} font-mono`}
          />
        </Field>
      </SectionCard>

      <SectionCard
        title="Approved Message Templates"
        subtitle="Variables supported: {{customerName}}, {{orderNumber}}, {{itemsSummary}}, {{shippingFee}}, {{total}}, {{paymentStatus}}, {{orderStatus}}, {{courierName}}, {{trackingNumber}}, {{trackingUrl}}"
      >
        <Field
          label="Order Confirmation Template"
          required
          error={errors["notifications.templates.orderConfirmation"]}
        >
          <textarea
            rows={3}
            value={n.templates.orderConfirmation}
            onChange={(e) =>
              setN({ templates: { ...n.templates, orderConfirmation: e.target.value } })
            }
            className={inputClass}
          />
        </Field>
        <Field
          label="Payment Confirmation Template"
          required
          error={errors["notifications.templates.paymentConfirmation"]}
        >
          <textarea
            rows={2}
            value={n.templates.paymentConfirmation}
            onChange={(e) =>
              setN({ templates: { ...n.templates, paymentConfirmation: e.target.value } })
            }
            className={inputClass}
          />
        </Field>
        <Field
          label="Shipping Notification Template"
          required
          error={errors["notifications.templates.shippingNotification"]}
        >
          <textarea
            rows={2}
            value={n.templates.shippingNotification}
            onChange={(e) =>
              setN({ templates: { ...n.templates, shippingNotification: e.target.value } })
            }
            className={inputClass}
          />
        </Field>
        <Field
          label="Delivery Confirmation Template"
          required
          error={errors["notifications.templates.deliveryConfirmation"]}
        >
          <textarea
            rows={2}
            value={n.templates.deliveryConfirmation}
            onChange={(e) =>
              setN({ templates: { ...n.templates, deliveryConfirmation: e.target.value } })
            }
            className={inputClass}
          />
        </Field>
      </SectionCard>

      <SectionCard
        title="Notification Event Preferences"
        subtitle="Choose which events notify the Customer and/or Seller."
      >
        <div className="space-y-3">
          {NOTIFICATION_LABELS.map((ev) => {
            const pref = n.events[ev.key];
            return (
              <div
                key={ev.key}
                className="rounded-xl border border-hairline bg-canvas/50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">{ev.title}</p>
                  <p className="text-xs text-ink-muted">{ev.desc}</p>
                </div>
                <div className="flex items-center gap-5 shrink-0">
                  <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pref.customer}
                      onChange={(e) => toggleEvent(ev.key, "customer", e.target.checked)}
                      className="accent-vermilion h-4 w-4"
                    />
                    Customer
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pref.seller}
                      onChange={(e) => toggleEvent(ev.key, "seller", e.target.checked)}
                      className="accent-vermilion h-4 w-4"
                    />
                    Seller
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard
        title="Notification Delivery History"
        subtitle="Recent WhatsApp dispatch logs and failed message retries."
        badge={
          <button
            type="button"
            onClick={loadLogs}
            className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-canvas px-3 py-1.5 text-xs font-semibold hover:border-ink"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? "animate-spin" : ""}`} /> Refresh
          </button>
        }
      >
        {retryFeedback && (
          <p className="text-xs text-ink-muted bg-canvas border border-hairline rounded-lg p-2.5">
            {retryFeedback}
          </p>
        )}
        {logs.length === 0 ? (
          <p className="text-xs text-ink-muted py-4 text-center">
            No WhatsApp notification logs recorded yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {logs.slice(0, 20).map((log) => (
              <div
                key={log.id}
                className="rounded-xl border border-hairline bg-canvas/50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-ink">
                      {log.orderNumber || log.requestNumber || "Order"}
                    </span>
                    <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded-full border border-hairline bg-surface">
                      {log.event}
                    </span>
                    <span
                      className={`font-mono text-[10px] uppercase px-2 py-0.5 rounded-full font-semibold ${
                        log.status === "sent"
                          ? "bg-[#FFD600] text-[#111111]"
                          : log.status === "failed"
                          ? "bg-[#111111]/5 text-[#111111]"
                          : "bg-[#FFD600]/20 text-[#111111]"
                      }`}
                    >
                      {log.status === "manual_ready" ? "Manual wa.me" : log.status}
                    </span>
                  </div>
                  <p className="text-ink-muted truncate">
                    To: +{log.recipientPhone} · {formatShortDate(log.createdAt)}
                  </p>
                  {log.error && <p className="text-[#111111] font-medium">{log.error}</p>}
                </div>

                {log.status === "failed" && (
                  <button
                    type="button"
                    onClick={() => {
                      const url = `https://wa.me/${log.recipientPhone}?text=${encodeURIComponent(
                        log.messageBody
                      )}`;
                      window.open(url, "_blank", "noopener,noreferrer");
                      setRetryFeedback(
                        `Opened manual WhatsApp retry for ${log.orderNumber || log.recipientPhone}.`
                      );
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-ink text-white px-3 py-1.5 text-xs font-semibold hover:bg-vermilion shrink-0"
                  >
                    <RefreshCw className="w-3 h-3" /> Retry via WhatsApp
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

export function PoliciesTab({ settings, errors, onChange }: TabProps) {
  const pol = settings.policies;
  const setPol = (patch: Partial<typeof pol>) =>
    onChange((prev) => ({
      ...prev,
      policies: { ...prev.policies, ...patch },
    }));

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#FFD600] bg-[#FFD600]/15 p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-[#111111] shrink-0 mt-0.5" />
        <div className="text-xs text-[#111111] space-y-1">
          <p className="font-semibold">Legal Review Notice</p>
          <p>
            Default texts are clearly marked as demo draft templates. Replace them with your
            legally reviewed business policies and uncheck Draft Status before publishing live.
          </p>
        </div>
      </div>

      <SectionCard
        title="Legal & Storefront Policies"
        subtitle="Automatically displayed on /policies on the customer website."
      >
        <ToggleRow
          label="Mark Policies as Demo Draft / Placeholder"
          description="Displays a clear draft notice on the storefront Policies page until legally approved."
          checked={pol.isDraftPlaceholder}
          onChange={(isDraftPlaceholder) => setPol({ isDraftPlaceholder })}
        />

        <Field label="Privacy Policy" required error={errors["policies.privacyPolicy"]}>
          <textarea
            rows={4}
            value={pol.privacyPolicy}
            onChange={(e) => setPol({ privacyPolicy: e.target.value })}
            className={inputClass}
          />
        </Field>
        <Field
          label="Terms & Conditions"
          required
          error={errors["policies.termsAndConditions"]}
        >
          <textarea
            rows={4}
            value={pol.termsAndConditions}
            onChange={(e) => setPol({ termsAndConditions: e.target.value })}
            className={inputClass}
          />
        </Field>
        <Field label="Shipping Policy" required error={errors["policies.shippingPolicy"]}>
          <textarea
            rows={4}
            value={pol.shippingPolicy}
            onChange={(e) => setPol({ shippingPolicy: e.target.value })}
            className={inputClass}
          />
        </Field>
        <Field
          label="Refund & Cancellation Policy"
          required
          error={errors["policies.refundAndCancellationPolicy"]}
        >
          <textarea
            rows={4}
            value={pol.refundAndCancellationPolicy}
            onChange={(e) => setPol({ refundAndCancellationPolicy: e.target.value })}
            className={inputClass}
          />
        </Field>
        <Field
          label="Customized Product Return Policy"
          required
          error={errors["policies.customProductReturnPolicy"]}
        >
          <textarea
            rows={4}
            value={pol.customProductReturnPolicy}
            onChange={(e) => setPol({ customProductReturnPolicy: e.target.value })}
            className={inputClass}
          />
        </Field>
      </SectionCard>
    </div>
  );
}
