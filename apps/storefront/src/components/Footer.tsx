import React from "react";
import Link from "next/link";
import { ArrowUpRight, Instagram, Mail, MapPin, Phone } from "lucide-react";
import { BrandMark } from "./BrandMark";

export function Footer() {
  return (
    <footer className="bg-primary text-background border-t border-primary">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-14 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-12">
          {/* Brand */}
          <div className="lg:col-span-4 space-y-5">
            <BrandMark dark />
            <p className="text-sm text-background/70 max-w-sm leading-relaxed">
              Your Space. Your Vibe. Museum-grade 300 GSM matte wall posters, weatherproof
              die-cut vinyl stickers, and a live custom print studio built for Gen Z spaces.
            </p>
            <a
              href="https://www.instagram.com/_genz_posters_/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-surface hover:bg-accent hover:border-accent transition-colors"
            >
              <Instagram className="w-4 h-4" />
              @_genz_posters_
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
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
              <li><Link href="/customize?type=poster" className="hover:text-white transition-colors">Custom Posters</Link></li>
              <li><Link href="/customize?type=sticker" className="hover:text-white transition-colors">Custom Stickers</Link></li>
            </ul>
          </div>

          {/* Policies */}
          <div className="lg:col-span-3 space-y-3.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-accent">
              Policies &amp; Support
            </h4>
            <ul className="space-y-2.5 text-sm text-background/75">
              <li><Link href="/track-order" className="hover:text-white transition-colors">Track Your Order</Link></li>
              <li><Link href="/policies#shipping" className="hover:text-white transition-colors">Shipping Policy</Link></li>
              <li><Link href="/policies#returns" className="hover:text-white transition-colors">Returns &amp; Replacement</Link></li>
              <li><Link href="/policies#privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link href="/policies#terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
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
                <Mail className="w-3.5 h-3.5 text-accent shrink-0" /> hello@genzposters.in
              </li>
              <li className="flex items-center gap-2 text-background/70 text-xs">
                <Phone className="w-3.5 h-3.5 text-accent shrink-0" /> +91 90000 12345
              </li>
              <li className="flex items-center gap-2 text-background/70 text-xs">
                <MapPin className="w-3.5 h-3.5 text-accent shrink-0" /> Pan-India Express Delivery
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-background/55">
          <p>© {new Date().getFullYear()} GENZ POSTERS. Your Space. Your Vibe.</p>
          <p>300 GSM Matte Prints · Waterproof Die-Cut Vinyl · Demo Platform</p>
        </div>
      </div>
    </footer>
  );
}
