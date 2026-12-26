"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Instagram, Lock, Mail, MapPin, Phone, Youtube, Globe } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { useStoreSettings } from "./SettingsProvider";

export function Footer() {
  const pathname = usePathname();
  const settings = useStoreSettings();
  const isBuildPack = pathname.startsWith("/build-pack");
  const { general, contact, social, shipping, storefront } = settings;

  const rawAdminUrl = process.env.NEXT_PUBLIC_ADMIN_URL?.trim() || "/admin/login";
  const adminPortalUrl = rawAdminUrl.endsWith("/login")
    ? rawAdminUrl
    : `${rawAdminUrl.replace(/\/+$/, "")}/admin/login`;

  const activeSocials: Array<{ label: string; url: string; icon: "ig" | "fb" | "yt" | "other" }> = [];
  if (social.instagram.enabled && social.instagram.url.trim()) {
    activeSocials.push({ label: "Instagram", url: social.instagram.url, icon: "ig" });
  }
  if (social.facebook.enabled && social.facebook.url.trim()) {
    activeSocials.push({ label: "Facebook", url: social.facebook.url, icon: "other" });
  }
  if (social.youtube.enabled && social.youtube.url.trim()) {
    activeSocials.push({ label: "YouTube", url: social.youtube.url, icon: "yt" });
  }
  for (const link of social.otherLinks) {
    if (link.enabled && link.url.trim()) {
      activeSocials.push({ label: link.label, url: link.url, icon: "other" });
    }
  }

  return (
    <footer
      style={
        isBuildPack
          ? { paddingBottom: "calc(var(--pack-sticky-bar-h, 112px) + 16px)" }
          : undefined
      }
      className="bg-primary text-background border-t border-primary"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-14 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-12">
          {/* Brand */}
          <div className="lg:col-span-4 space-y-5">
            <BrandMark dark />
            <p className="text-sm text-background/70 max-w-sm leading-relaxed">
              {general.tagline} Museum-grade 300 GSM matte wall posters, weatherproof
              die-cut vinyl stickers, and a live custom print studio built for Gen Z spaces.
            </p>
            {activeSocials.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {activeSocials.map((soc) => (
                  <a
                    key={`${soc.label}-${soc.url}`}
                    href={soc.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-surface hover:bg-accent hover:border-accent transition-colors"
                  >
                    {soc.icon === "ig" ? (
                      <Instagram className="w-4 h-4" />
                    ) : soc.icon === "yt" ? (
                      <Youtube className="w-4 h-4" />
                    ) : (
                      <Globe className="w-4 h-4" />
                    )}
                    {soc.label}
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Shop */}
          <div className="lg:col-span-2 space-y-3.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-accent">
              Shop
            </h4>
            <ul className="space-y-2.5 text-sm text-background/75">
              <li><Link href="/posters" className="hover:text-white transition-colors">Wall Posters</Link></li>
              <li><Link href="/stickers" className="hover:text-white transition-colors">Vinyl Stickers</Link></li>
              <li><Link href="/shop?type=wall_pack" className="hover:text-white transition-colors">Combo Wall Packs</Link></li>
              <li><Link href="/customize/poster" className="hover:text-white transition-colors">Custom Posters</Link></li>
              <li><Link href="/customize/sticker" className="hover:text-white transition-colors">Custom Stickers</Link></li>
            </ul>
          </div>

          {/* Policies */}
          <div className="lg:col-span-3 space-y-3.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-accent">
              Policies &amp; Support
            </h4>
            <ul className="space-y-2.5 text-sm text-background/75">
              <li><Link href="/policies#shipping" className="hover:text-white transition-colors">Shipping Policy</Link></li>
              <li><Link href="/policies#returns" className="hover:text-white transition-colors">Refund &amp; Cancellation</Link></li>
              <li><Link href="/policies#custom-returns" className="hover:text-white transition-colors">Custom Print Returns</Link></li>
              <li><Link href="/policies#privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link href="/policies#terms" className="hover:text-white transition-colors">Terms &amp; Conditions</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div className="lg:col-span-3 space-y-3.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-accent">
              Contact Us
            </h4>
            <ul className="space-y-2.5 text-sm text-background/75">
              <li><Link href="/about" className="hover:text-white transition-colors">About Our Studio</Link></li>
              <li><Link href="/contact" className="hover:text-white transition-colors">Bulk &amp; College Fests</Link></li>
              <li className="flex items-center gap-2 pt-1 text-background/70 text-xs">
                <Mail className="w-3.5 h-3.5 text-accent shrink-0" /> {contact.supportEmail}
              </li>
              <li className="flex items-center gap-2 text-background/70 text-xs">
                <Phone className="w-3.5 h-3.5 text-accent shrink-0" /> {contact.primaryPhone}
              </li>
              <li className="flex items-center gap-2 text-background/70 text-xs">
                <MapPin className="w-3.5 h-3.5 text-accent shrink-0" />{" "}
                {shipping.deliveryLocations}
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-background/55">
          <p className="text-center sm:text-left">{storefront.footerCopyrightText}</p>
          <div className="flex items-center gap-3 self-end sm:self-auto">
            <p className="text-right">
              {general.city}, {general.state} · {contact.operatingHours}
            </p>
            <a
              href={adminPortalUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Admin Portal"
              aria-label="Admin Portal"
              className="group relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-background/45 hover:border-white/25 hover:bg-white/10 hover:text-white transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <Lock className="w-3.5 h-3.5 transition-transform duration-200 group-hover:scale-110" />
              <span
                role="tooltip"
                className="pointer-events-none absolute bottom-full right-0 mb-2 whitespace-nowrap rounded-md bg-surface px-2.5 py-1 text-[11px] font-medium text-primary shadow-md opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-150"
              >
                Admin Portal
              </span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
