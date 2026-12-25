"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Menu,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { BrandMark } from "./BrandMark";
import { useCart } from "./CartProvider";
import { useAuth } from "./AuthProvider";
import { useStoreSettings } from "./SettingsProvider";
import { Button } from "./ui";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/posters", label: "Posters" },
  { href: "/stickers", label: "Stickers" },
  { href: "/build-pack", label: "Build Pack" },
  { href: "/customize", label: "Customize", highlight: true },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { totals, openDrawer } = useCart();
  const { user } = useAuth();
  const settings = useStoreSettings();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!mobileOpen && !searchOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen, searchOpen]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim();
    if (!cleaned) return;
    setSearchOpen(false);
    setMobileOpen(false);
    router.push(`/shop?search=${encodeURIComponent(cleaned)}`);
    setQuery("");
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-surface border-b border-secondary">
      {/* 1. Announcement Bar */}
      {settings.storefront.announcementEnabled && settings.storefront.announcementText.trim() && (
        <div className="bg-primary text-background px-4 py-2 text-center">
          <p className="text-[11px] sm:text-xs font-medium tracking-wide">
            {settings.storefront.announcementText}
          </p>
        </div>
      )}

      {/* 2. Sticky Navigation */}
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="lg:hidden rounded-xl p-2 -ml-2 text-primary hover:bg-secondary/50 transition-colors"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <BrandMark />
        </div>

        {/* Desktop Nav */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-7">
          {NAV_LINKS.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname === link.href.split("?")[0] && !link.href.includes("?");
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative inline-flex items-center gap-1.5 text-sm font-medium transition-colors ${
                  link.highlight
                    ? "bg-accent text-primary px-3 py-1 rounded-full font-semibold hover:bg-accent-hover"
                    : active
                    ? "text-primary font-semibold py-1"
                    : "text-muted hover:text-primary py-1"
                }`}
              >
                {link.highlight && <Sparkles className="w-3.5 h-3.5" />}
                {link.label}
                {active && !link.highlight && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-primary" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Search, Account & Cart */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            className="rounded-xl p-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center text-primary hover:bg-secondary/50 transition-colors"
            aria-label="Search"
            aria-expanded={searchOpen}
          >
            <Search className="h-[18px] w-[18px]" />
          </button>

          <Link
            href="/account"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 min-h-[44px] text-primary hover:bg-secondary/50 transition-colors"
            aria-label="Account"
          >
            <User className="h-[18px] w-[18px]" />
            {user && (
              <span className="text-xs font-medium hidden xl:inline">
                {user.displayName.split(" ")[0]}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={openDrawer}
            className="inline-flex items-center gap-1.5 sm:gap-2 rounded-xl bg-primary text-surface px-3 sm:px-3.5 min-h-[42px] text-xs font-medium hover:bg-accent transition-colors"
            aria-label={`Cart (${totals.itemCount} items)`}
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Cart</span>
            <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-bold text-white">
              {totals.itemCount}
            </span>
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-secondary bg-background"
          >
            <form
              onSubmit={handleSearch}
              className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-10 py-3"
            >
              <Search className="h-4 w-4 text-muted shrink-0" />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search posters, stickers, JDM, anime, F1, Bauhaus..."
                aria-label="Search catalog"
                className="flex-1 bg-transparent text-sm text-primary placeholder:text-muted/70 focus:outline-none"
              />
              <Button type="submit" variant="primary" size="sm">
                Search
              </Button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded-lg p-1.5 text-muted hover:text-primary hover:bg-secondary/60"
                aria-label="Close search"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-[70] bg-primary/45 lg:hidden"
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 36 }}
              className="fixed inset-y-0 left-0 z-[80] w-[84%] max-w-xs bg-surface border-r border-secondary flex flex-col lg:hidden"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile menu"
            >
              <div className="flex items-center justify-between px-5 h-16 border-b border-secondary">
                <BrandMark />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg p-1.5 text-primary hover:bg-secondary/50"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto px-5 py-6 flex flex-col gap-1">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between py-3.5 border-b border-secondary/70 font-display text-lg font-bold ${
                      link.highlight ? "text-accent" : "text-primary"
                    }`}
                  >
                    <span>{link.label}</span>
                    {link.highlight && <Sparkles className="w-4 h-4" />}
                  </Link>
                ))}
                <Link
                  href="/shop"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between py-3.5 border-b border-secondary/70 font-display text-lg font-bold text-primary"
                >
                  <span>Shop All Drops</span>
                </Link>
                <Link
                  href="/account"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between py-3.5 border-b border-secondary/70 font-display text-lg font-bold text-primary"
                >
                  <span>Account</span>
                  <User className="w-4 h-4" />
                </Link>
                <Link
                  href="/contact"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between py-3.5 font-display text-lg font-bold text-primary"
                >
                  <span>Contact &amp; Bulk</span>
                </Link>
              </nav>
              <div className="m-4 rounded-2xl p-4 bg-background border border-secondary">
                <p className="text-xs font-semibold text-primary mb-1">
                  Free Delivery &amp; Offers
                </p>
                <p className="text-xs text-muted leading-relaxed">
                  Free delivery on orders of ₹299 or more. Use code <strong>GENZ10</strong> for
                  10% off.
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
