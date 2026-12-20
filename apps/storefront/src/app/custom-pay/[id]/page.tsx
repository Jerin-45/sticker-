"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { CheckCircle2, Lock, QrCode, ShieldCheck } from "lucide-react";
import { getServices } from "@genz/firebase";
import {
  formatINR,
  getCustomRequestStatusMeta,
  type CustomRequest,
} from "@genz/shared";
import { Badge, Button, buttonClasses, Input } from "@/components/ui";

function CustomPayContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const id = params?.id ?? "";
  const token = searchParams.get("token") ?? "";

  const [request, setRequest] = useState<CustomRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [utr, setUtr] = useState("UPI-DEMO-908123");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getServices()
      .customRequests.getRequestById(id)
      .then(setRequest)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center text-xs text-muted">
        Verifying secure payment link...
      </div>
    );
  }

  const tokenValid = Boolean(request && token && request.paymentToken === token);

  if (!request || !tokenValid) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center space-y-4">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary mx-auto">
          <Lock className="w-6 h-6 text-accent" />
        </div>
        <h1 className="font-display font-bold text-2xl">Invalid or Expired Payment Link</h1>
        <p className="text-sm text-muted">
          This payment link requires a valid approval token from GENZ POSTERS.
        </p>
        <Link href="/" className={buttonClasses({ variant: "primary", size: "md" })}>
          Return Home
        </Link>
      </div>
    );
  }

  const finalPrice = request.finalPrice ?? request.estimatedPrice;
  const shippingFee = request.shippingFee ?? 0;
  const totalPayable = request.totalPayable ?? finalPrice + shippingFee;
  const statusMeta = getCustomRequestStatusMeta(request.status);

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!utr.trim()) {
      setError("Enter a demo UPI reference ID.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const updated = await getServices().customRequests.updateRequestStatus(
        request.id,
        "payment_verification",
        { paymentReference: utr.trim() }
      );
      setRequest(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit payment reference.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-14 space-y-6">
      <div className="rounded-2xl border border-secondary bg-surface p-6 sm:p-8 space-y-6 shadow-subtle">
        <div className="flex items-start justify-between gap-4 border-b border-secondary pb-4">
          <div>
            <Badge variant="dark">Approved Custom Print · Locked Pricing</Badge>
            <h1 className="font-display font-bold text-2xl mt-2">
              Request {request.requestNumber}
            </h1>
            <p className="text-xs text-muted mt-0.5">
              {request.customerName} · {request.kind.toUpperCase()} ({request.spec.size} ·{" "}
              {request.spec.finish}) × {request.quantity}
            </p>
          </div>
          <span className={`rounded-full text-xs font-semibold px-3 py-1 border ${statusMeta.colorClass}`}>
            {statusMeta.label}
          </span>
        </div>

        {/* Locked Pricing Breakdown */}
        <div className="rounded-xl border border-secondary bg-background p-4 space-y-2 text-sm">
          <div className="flex justify-between text-muted">
            <span>Approved Print Price</span>
            <span className="font-medium text-primary">{formatINR(finalPrice)}</span>
          </div>
          <div className="flex justify-between text-muted">
            <span>Shipping Charges</span>
            <span className="font-medium text-primary">
              {shippingFee === 0 ? "FREE" : formatINR(shippingFee)}
            </span>
          </div>
          <div className="flex justify-between pt-2 border-t border-secondary font-display font-bold text-xl text-primary">
            <span>Locked Total Payable</span>
            <span>{formatINR(totalPayable)}</span>
          </div>
        </div>

        {request.status === "awaiting_payment" ? (
          <form onSubmit={handleSubmitPayment} className="space-y-4">
            <div className="rounded-xl border border-secondary bg-background p-4 flex items-center gap-4">
              <QrCode className="w-12 h-12 text-primary shrink-0" />
              <div className="text-xs">
                <p className="font-semibold text-primary">Demo UPI Payment</p>
                <p className="text-muted">
                  UPI ID: <strong className="font-mono text-primary">genzposters@okicici</strong>
                </p>
                <p className="text-muted mt-0.5">
                  No real charge — enter a demo reference to submit for verification.
                </p>
              </div>
            </div>

            <Input
              label="Demo UPI Reference / UTR"
              required
              value={utr}
              onChange={(e) => setUtr(e.target.value)}
              placeholder="e.g. UPI-DEMO-908123"
            />
            {error && <p className="text-xs text-accent font-medium">{error}</p>}
            <Button type="submit" variant="primary" size="lg" fullWidth loading={submitting}>
              Confirm Demo Payment ({formatINR(totalPayable)})
            </Button>
          </form>
        ) : (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                Payment reference received ({request.paymentReference ?? "Verified"}).
              </p>
              <p className="mt-0.5">
                Current status: <strong>{statusMeta.label}</strong>. Our studio will update
                you on WhatsApp as printing &amp; shipping progress.
              </p>
            </div>
          </div>
        )}

        <p className="text-xs text-muted flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-700" />
          Approved pricing is locked by admin and cannot be altered.
        </p>
      </div>
    </div>
  );
}

export default function CustomPayPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-lg px-4 py-24 text-center text-xs text-muted">
          Loading payment details...
        </div>
      }
    >
      <CustomPayContent />
    </Suspense>
  );
}
