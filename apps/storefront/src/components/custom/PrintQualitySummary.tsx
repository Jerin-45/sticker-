"use client";

import React from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

export function PrintQualitySummary({
  naturalDims,
  fileSizeMb,
  croppedWidth,
  croppedHeight,
  aspectMessage,
  aspectWarning,
  dpiReport,
}: {
  naturalDims: { width: number; height: number };
  fileSizeMb: number;
  croppedWidth?: number;
  croppedHeight?: number;
  aspectMessage?: string | null;
  aspectWarning?: boolean;
  dpiReport: {
    effectiveDpi: number;
    tier: "excellent" | "review_flagged" | "below_minimum";
    label: string;
    message: string;
  } | null;
}) {
  return (
    <div className="w-full max-w-full min-w-0 rounded-xl border border-secondary bg-background p-3.5 sm:p-4 space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <span className="text-muted break-words">
          Original:{" "}
          <strong className="font-mono text-primary">
            {naturalDims.width} × {naturalDims.height} px
          </strong>{" "}
          ({fileSizeMb} MB)
        </span>
        {croppedWidth && croppedHeight && (
          <span className="text-muted">
            Cropped:{" "}
            <strong className="font-mono text-primary">
              {Math.round(croppedWidth)} × {Math.round(croppedHeight)} px
            </strong>
          </span>
        )}
      </div>

      {aspectMessage && (
        <p
          className={`flex items-center gap-1.5 ${
            aspectWarning ? "text-amber-700" : "text-emerald-700"
          }`}
        >
          {aspectWarning ? (
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          )}
          {aspectMessage}
        </p>
      )}

      {dpiReport && (
        <div
          className={`rounded-xl p-3 border flex items-start gap-2.5 ${
            dpiReport.tier === "excellent"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : dpiReport.tier === "review_flagged"
              ? "bg-amber-50 border-amber-200 text-amber-900"
              : "bg-accent/10 border-accent text-primary"
          }`}
        >
          {dpiReport.tier === "excellent" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-accent shrink-0 mt-0.5" />
          )}
          <div className="space-y-0.5">
            <p className="font-semibold">
              Effective Print DPI: {dpiReport.effectiveDpi} DPI — {dpiReport.label}
            </p>
            <p className="opacity-85">{dpiReport.message}</p>
          </div>
        </div>
      )}
    </div>
  );
}
