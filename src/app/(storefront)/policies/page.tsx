import React from "react";
import Link from "next/link";
import { AlertTriangle, FileText, PackageCheck, RefreshCw, ShieldCheck, Truck } from "lucide-react";
import { buttonClasses } from "@/components/ui";
import { readPublicStoreSettingsServer } from "@/lib/server/settingsStore";

export const dynamic = "force-dynamic";

export default function PoliciesPage() {
  const settings = readPublicStoreSettingsServer();
  const { policies, general } = settings;

  const SECTIONS = [
    {
      id: "shipping",
      icon: Truck,
      title: "Shipping Policy",
      body: policies.shippingPolicy,
    },
    {
      id: "returns",
      icon: RefreshCw,
      title: "Refund & Cancellation Policy",
      body: policies.refundAndCancellationPolicy,
    },
    {
      id: "custom-returns",
      icon: PackageCheck,
      title: "Customized Product Return Policy",
      body: policies.customProductReturnPolicy,
    },
    {
      id: "privacy",
      icon: ShieldCheck,
      title: "Privacy Policy",
      body: policies.privacyPolicy,
    },
    {
      id: "terms",
      icon: FileText,
      title: "Terms & Conditions",
      body: policies.termsAndConditions,
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 lg:py-16 space-y-10">
      <div className="border-b border-secondary pb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent mb-1.5">
          {general.storeName} · Store Policies
        </p>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-primary">
          Shipping, Returns &amp; Privacy
        </h1>
      </div>

      {policies.isDraftPlaceholder && (
        <div className="rounded-2xl border border-[#FFD600] bg-[#FFD600]/15 p-4 flex items-start gap-3 text-xs text-[#111111]">
          <AlertTriangle className="w-4 h-4 text-[#111111] shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Demo Policy Notice</p>
            <p className="mt-0.5">
              These policy texts are currently marked as demo draft templates and are not yet
              legally approved business policies.
            </p>
          </div>
        </div>
      )}

      <div className="space-y-6">
        {SECTIONS.map((sec) => (
          <section
            key={sec.id}
            id={sec.id}
            className="rounded-2xl border border-secondary bg-surface p-6 sm:p-8 space-y-3 scroll-mt-28"
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-background border border-secondary flex items-center justify-center">
                <sec.icon className="w-5 h-5 text-accent" />
              </div>
              <h2 className="font-display font-bold text-xl text-primary">{sec.title}</h2>
            </div>
            <p className="text-sm text-muted leading-relaxed whitespace-pre-line">{sec.body}</p>
          </section>
        ))}
      </div>

      <div className="pt-2">
        <Link href="/contact" className={buttonClasses({ variant: "primary", size: "md" })}>
          Contact Support
        </Link>
      </div>
    </div>
  );
}
