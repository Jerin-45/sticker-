"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingCart,
  Sparkles,
  Tag,
  Users,
  X,
} from "lucide-react";
import { getServices } from "@genz/firebase";
import type { UserProfile } from "@genz/shared";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/orders", label: "Orders", icon: ShoppingCart },
  { href: "/products", label: "Products", icon: Package },
  { href: "/custom-requests", label: "Custom Queue", icon: Sparkles },
  { href: "/coupons", label: "Coupons", icon: Tag },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const services = getServices();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [checking, setChecking] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [email, setEmail] = useState("admin@genzposters.in");
  const [password, setPassword] = useState("genzadmin2026");
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    services.auth.getCurrentUser().then((u) => {
      setUser(u && u.role === "admin" ? u : null);
      setChecking(false);
    });
  }, [services]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const signed = await services.auth.signIn(email, password);
      if (signed.role !== "admin") {
        setAuthError("This email is not on the admin allowlist (use admin@genzposters.in).");
        return;
      }
      setUser(signed);
    } catch {
      setAuthError("Invalid credentials. Try admin@genzposters.in.");
    }
  };

  const handleSignOut = async () => {
    await services.auth.signOut();
    setUser(null);
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas font-mono text-xs uppercase tracking-widest text-ink-muted">
        Initializing Admin Console...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-obsidian text-canvas flex items-center justify-center p-4">
        <div className="w-full max-w-md border border-white/15 bg-[#151517] p-8 space-y-6">
          <div className="flex items-center gap-3">
            <span className="h-10 w-10 bg-lime text-ink font-display font-black text-lg flex items-center justify-center">
              GZ
            </span>
            <div>
              <h1 className="font-display font-black uppercase text-xl tracking-tight leading-none">
                GENZ POSTERS
              </h1>
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-lime mt-1">
                Private Admin Portal
              </p>
            </div>
          </div>

          <div className="border border-white/10 bg-white/5 p-3.5 text-xs text-canvas/80 flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-lime shrink-0 mt-0.5" />
            <span>
              Running in <strong>{services.mode === "mock" ? "DEMO MODE" : "FIREBASE LIVE"}</strong>.
              Use <code className="text-lime">admin@genzposters.in</code> to enter.
            </span>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-widest text-canvas/60 mb-1.5">
                Admin Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full bg-obsidian border border-white/20 px-3.5 py-3 text-sm text-white focus:outline-none focus:border-lime"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-widest text-canvas/60 mb-1.5">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full bg-obsidian border border-white/20 px-3.5 py-3 text-sm text-white focus:outline-none focus:border-lime"
              />
            </div>
            {authError && <p className="text-xs text-vermilion">{authError}</p>}
            <button
              type="submit"
              className="w-full bg-lime text-ink py-3.5 font-mono text-xs font-bold uppercase tracking-[0.2em] hover:bg-vermilion hover:text-white transition-colors"
            >
              Enter Command Center
            </button>
          </form>
        </div>
      </div>
    );
  }

  const storefrontUrl = process.env.NEXT_PUBLIC_STOREFRONT_URL ?? "http://localhost:3000";

  const sidebarContent = (
    <div className="flex h-full flex-col bg-obsidian text-canvas border-r border-white/10">
      <div className="flex items-center justify-between px-5 h-16 border-b border-white/10">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="h-8 w-8 bg-lime text-ink font-display font-black text-sm flex items-center justify-center">
            GZ
          </span>
          <div className="leading-none">
            <p className="font-display font-black text-sm uppercase tracking-tight">GENZ</p>
            <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-lime">
              Admin
            </p>
          </div>
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden text-canvas/70 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-lime text-ink font-bold"
                  : "text-canvas/75 hover:bg-white/10 hover:text-white"
              }`}
            >
              <item.icon className="w-4 h-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3">
        <a
          href={storefrontUrl}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-between px-3 py-2 border border-white/15 font-mono text-[10px] uppercase tracking-widest text-canvas/80 hover:border-lime hover:text-lime transition-colors"
        >
          <span>View Storefront</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </a>
        <div className="flex items-center justify-between px-1">
          <div className="min-w-0">
            <p className="text-xs font-semibold truncate">{user.displayName}</p>
            <p className="font-mono text-[10px] text-canvas/50 truncate">{user.email}</p>
          </div>
          <button
            onClick={handleSignOut}
            className="p-1.5 text-canvas/60 hover:text-vermilion transition-colors"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-canvas">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-ink/60" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-64 h-full">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-surface/95 backdrop-blur-sm border-b border-hairline px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 text-ink hover:text-vermilion"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink-muted hidden sm:inline">
              GENZ POSTERS · Studio Operations
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider border ${
                services.mode === "mock"
                  ? "bg-lime/40 border-ink/20 text-ink"
                  : "bg-emerald-100 border-emerald-300 text-emerald-800"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  services.mode === "mock" ? "bg-vermilion" : "bg-emerald-600"
                }`}
              />
              {services.mode === "mock" ? "Demo Mode · Mock Data" : "Live · Firebase"}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
