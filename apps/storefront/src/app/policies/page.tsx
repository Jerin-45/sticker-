import React from "react";
import Link from "next/link";
import { ShieldCheck, Truck, RefreshCw, FileText } from "lucide-react";
import { buttonClasses } from "@/components/ui";

const SECTIONS = [
  {
    id: "shipping",
    icon: Truck,
    title: "Shipping Policy",
    body: "All orders are packed in rigid, bend-proof kraft mailers and dispatched within 24–48 business hours. Free Pan-India express shipping applies automatically on orders above ₹499; orders under ₹499 carry a flat ₹59 shipping fee. Cash on Delivery (COD) is available nationwide with a ₹49 handling fee.",
  },
  {
    id: "returns",
    icon: RefreshCw,
    title: "Returns & Damage Replacement",
    body: "If your poster or sticker pack arrives damaged, bent, or misprinted, share an unboxing photo within 48 hours of delivery at hello@genzposters.in and we will ship a free replacement immediately. Because custom-uploaded prints are made to order, they are eligible for replacement on print defects or transit damage.",
  },
  {
    id: "privacy",
    icon: ShieldCheck,
    title: "Privacy Policy",
    body: "We only collect shipping, contact, and order details required to fulfill your prints and share delivery updates. Custom artwork uploads are used strictly for printing your order and are never sold or shared with third parties.",
  },
  {
    id: "terms",
    icon: FileText,
    title: "Terms of Service",
    body: "By placing an order on GENZ POSTERS, you confirm you hold the rights or personal license to print any artwork uploaded through the Custom Studio. Promotional codes and automatic multi-buy poster bundle discounts apply at checkout according to active store thresholds.",
  },
];

export default function PoliciesPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 lg:py-16 space-y-10">
      <div className="border-b border-secondary pb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent mb-1.5">
          Store Policies
        </p>
        <h1 className="font-display font-bold text-4xl text-primary">
          Shipping, Returns &amp; Privacy
        </h1>
      </div>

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
            <p className="text-sm text-muted leading-relaxed">{sec.body}</p>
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
