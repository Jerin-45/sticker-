"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Boxes,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FolderTree,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Package,
  PlusCircle,
  Settings,
  ShoppingCart,
  Sparkles,
  Tag,
  Users,
  X,
} from "lucide-react";
import { getServices } from "@genz/firebase";
import type { UserProfile } from "@genz/shared";
import { isAuthorizedAdmin } from "@/lib/authGuard";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard Overview", icon: LayoutDashboard },
  { href: "/products", label: "Products", icon: Package },
  { href: "/products/new", label: "Add Product", icon: PlusCircle },
  { href: "/categories", label: "Categories", icon: FolderTree },
  { href: "/custom-requests", label: "Custom Requests", icon: Sparkles },
  { href: "/orders", label: "Orders", icon: ShoppingCart },
  { href: "/payments", label: "Payments", icon: CreditCard },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/offers", label: "Offers", icon: Tag },
  { href: "/inventory", label: "Inventory", icon: Boxes },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const services = getServices();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [checking, setChecking] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    services.auth.getCurrentUser().then((u) => {
      setUser(isAuthorizedAdmin(u) ? u : null);
      setChecking(false);
    });
  }, [services]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const signed = await services.auth.signIn(email, password);
      if (!isAuthorizedAdmin(signed)) {
        await services.auth.signOut();
        setAuthError(
          "This account does not have admin access. In Demo Mode, use admin@genzposters.in."
        );
        return;
      }
      setUser(signed);
    } catch {
      setAuthError("Sign in failed. Please check your credentials.");
    }
  };

  const handleDemoLogin = async () => {
    setAuthError(null);
    const signed = await services.auth.signIn("admin@genzposters.in", "demo-admin");
    setUser(signed);
  };

  const handleSignOut = async () => {
    await services.auth.signOut();
    setUser(null);
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas text-xs font-medium text-ink-muted">
        Loading GENZ POSTERS Admin...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] text-[#111111] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-[#E5E5E5] bg-white p-8 space-y-6 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="h-11 w-11 rounded-xl bg-[#111111] text-white font-display font-bold text-base flex items-center justify-center">
              GZ
            </span>
            <div>
              <h1 className="font-display font-bold text-xl tracking-tight leading-none">
                GENZ POSTERS
              </h1>
              <p className="text-xs text-[#6B6B6B] mt-1">
                Private Admin Portal · Your Space. Your Vibe.
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold text-[#111111] mb-1.5"
              >
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="admin@genzposters.in"
                className="w-full rounded-xl bg-[#FAF9F6] border border-[#E5E5E5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-[#111111] mb-1.5"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                className="w-full rounded-xl bg-[#FAF9F6] border border-[#E5E5E5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
              />
            </div>
            {authError && (
              <p role="alert" className="text-xs font-medium text-[#FF5722]">
                {authError}
              </p>
            )}
            <button
              type="submit"
              className="w-full rounded-xl bg-[#FF5722] text-white py-3 text-sm font-semibold hover:bg-[#E64A19] transition-colors"
            >
              Sign In to Admin Portal
            </button>
          </form>

          {services.mode === "mock" && (
            <div className="rounded-xl border border-[#E5E5E5] bg-[#FAF9F6] p-4 space-y-2.5">
              <div className="flex items-start gap-2 text-xs text-[#111111]">
                <Lock className="w-4 h-4 text-[#FF5722] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    Demo Login (Local Client Demonstration Only)
                  </p>
                  <p className="text-[#6B6B6B] mt-0.5">
                    Not for production. Sign in immediately as{" "}
                    <code className="font-mono text-[#111111]">admin@genzposters.in</code>.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDemoLogin}
                className="w-full rounded-xl bg-[#111111] text-white py-2.5 text-xs font-semibold hover:bg-[#111111]/90 transition-colors"
              >
                Continue with Demo Admin
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  const sidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-[#111111] text-white border-r border-white/10">
      <div className="flex items-center justify-between px-4 h-16 border-b border-white/10">
        <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
          <span className="h-8 w-8 rounded-lg bg-[#FF5722] text-white font-display font-bold text-sm flex items-center justify-center shrink-0">
            GZ
          </span>
          {(!collapsed || isMobile) && (
            <div className="leading-none truncate">
              <p className="font-display font-bold text-sm tracking-tight">GENZ POSTERS</p>
              <p className="text-[10px] text-white/60 mt-0.5">Admin Console</p>
            </div>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="text-white/70 hover:text-white p-1"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="text-white/60 hover:text-white p-1 rounded-lg hover:bg-white/10"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        )}
      </div>

      <nav aria-label="Admin navigation" className="flex-1 px-2.5 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : item.href === "/products"
              ? pathname === "/products"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed && !isMobile ? item.label : undefined}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-[#FF5722] text-white font-semibold"
                  : "text-white/75 hover:bg-white/10 hover:text-white"
              } ${collapsed && !isMobile ? "justify-center px-2" : ""}`}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10">
        <div
          className={`flex items-center ${
            collapsed && !isMobile ? "justify-center" : "justify-between px-1"
          }`}
        >
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">{user.displayName}</p>
              <p className="text-[10px] text-white/55 truncate">{user.email}</p>
            </div>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            className="p-2 rounded-lg text-white/65 hover:text-[#FF5722] hover:bg-white/10 transition-colors"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAF9F6]">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-200 ${
          collapsed ? "w-[72px]" : "w-60"
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 h-full">{sidebarContent(true)}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-[#E5E5E5] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg p-1.5 text-[#111111] hover:bg-[#FAF9F6]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-semibold text-[#6B6B6B] hidden sm:inline">
              GENZ POSTERS · Private Business Console
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold border ${
                services.mode === "mock"
                  ? "bg-[#FAF9F6] border-[#E5E5E5] text-[#111111]"
                  : "bg-emerald-50 border-emerald-200 text-emerald-800"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  services.mode === "mock" ? "bg-[#FF5722]" : "bg-emerald-600"
                }`}
              />
              {services.mode === "mock" ? "Demo Mode" : "Firebase Live"}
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
