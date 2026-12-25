"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Boxes,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PlusCircle,
  Settings,
  ShoppingCart,
  Sparkles,
  Store,
  Tag,
  Users,
  X,
} from "lucide-react";
import { getServices } from "@/lib/firebase";
import type { UserProfile } from "@/lib/shared";
import { isAuthorizedAdmin } from "@/lib/admin/authGuard";
import { AdminDrawer } from "./AdminDrawer";

const NAV_ITEMS = [
  {
    href: "/admin",
    label: "Dashboard",
    icon: LayoutDashboard,
    match: (p: string) => p === "/admin",
  },
  {
    href: "/admin/products",
    label: "Products",
    icon: Package,
    match: (p: string) =>
      p.startsWith("/admin/products") ||
      p.startsWith("/admin/categories") ||
      p.startsWith("/admin/inventory"),
  },
  {
    href: "/admin/orders",
    label: "Orders",
    icon: ShoppingCart,
    match: (p: string) => p.startsWith("/admin/orders"),
  },
  {
    href: "/admin/custom-requests",
    label: "Custom Requests",
    icon: Sparkles,
    match: (p: string) => p.startsWith("/admin/custom-requests"),
  },
  {
    href: "/admin/customers",
    label: "Customers",
    icon: Users,
    match: (p: string) => p.startsWith("/admin/customers"),
  },
  {
    href: "/admin/payments",
    label: "Sales & Payments",
    icon: CreditCard,
    match: (p: string) =>
      p.startsWith("/admin/payments") || p.startsWith("/admin/reports"),
  },
  {
    href: "/admin/offers",
    label: "Offers & Coupons",
    icon: Tag,
    match: (p: string) =>
      p.startsWith("/admin/offers") || p.startsWith("/admin/coupons"),
  },
  {
    href: "/admin/settings",
    label: "Settings",
    icon: Settings,
    match: (p: string) => p.startsWith("/admin/settings"),
  },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const services = getServices();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [checking, setChecking] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const isLoginRoute = pathname === "/admin/login";

  useEffect(() => {
    if (!sidebarOpen) return;
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => { if (desktop.matches) setSidebarOpen(false); };
    desktop.addEventListener("change", closeOnDesktop);
    closeOnDesktop();
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [sidebarOpen]);

  useEffect(() => {
    if (isLoginRoute) {
      setChecking(false);
      return;
    }
    let mounted = true;
    Promise.all([
      services.auth.getCurrentUser(),
      fetch("/api/admin/auth/session", { cache: "no-store" })
        .then((r) => (r.ok ? (r.json() as Promise<{ authenticated: boolean; email?: string | null }>) : { authenticated: false, email: null }))
        .catch(() => ({ authenticated: false, email: null })),
    ]).then(([u, sess]) => {
      if (!mounted) return;
      if (sess.authenticated && isAuthorizedAdmin(u)) {
        setUser(u);
      } else if (sess.authenticated && sess.email) {
        setUser({
          uid: "admin_session",
          email: sess.email,
          displayName: "GENZ Admin",
          role: "admin",
          createdAt: new Date().toISOString(),
        });
      } else {
        setUser(null);
        router.replace("/admin/login");
      }
      setChecking(false);
    });
    return () => {
      mounted = false;
    };
  }, [services, isLoginRoute, router]);

  const handleSignOut = async () => {
    await fetch("/api/admin/auth/session", { method: "DELETE" }).catch(() => {});
    await services.auth.signOut();
    setUser(null);
    router.replace("/admin/login");
  };

  if (isLoginRoute) {
    return <>{children}</>;
  }

  if (checking || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas text-xs font-medium text-ink-muted">
        Redirecting to GENZ POSTERS Admin Login...
      </div>
    );
  }

  const sidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-[#111111] text-white border-r border-white/10">
      <div className="flex items-center justify-between px-4 h-16 border-b border-white/10">
        <Link href="/admin" onClick={() => setSidebarOpen(false)} className="flex items-center gap-2.5 overflow-hidden">
          <span className="h-8 w-8 rounded-lg bg-[#111111] border border-white/15 p-1 flex items-center justify-center shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/genz-logo.png"
              alt="GENZ POSTERS"
              className="h-full w-full object-contain"
            />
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
            className="text-white/70 hover:text-white min-h-[44px] min-w-[44px] inline-flex items-center justify-center shrink-0 rounded-lg"
            data-drawer-close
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
          const active = item.match(pathname);
          return (
            <React.Fragment key={item.href}>
              <Link
                href={item.href}
                title={collapsed && !isMobile ? item.label : undefined}
                aria-label={item.label}
                aria-current={pathname === item.href ? "page" : undefined}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl min-h-[44px] px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#FFD600] text-[#111111] font-semibold"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                } ${collapsed && !isMobile ? "justify-center px-2" : ""}`}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
              </Link>
              {item.href === "/admin" && (
                <a
                  href="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  title={collapsed && !isMobile ? "View Store" : undefined}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 rounded-xl min-h-[44px] px-3 py-2.5 text-sm font-medium text-white/80 hover:bg-white/10 hover:text-[#FFD600] transition-colors ${
                    collapsed && !isMobile ? "justify-center px-2" : "justify-between"
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Store className="w-4 h-4 shrink-0 text-[#FFD600]" />
                    {(!collapsed || isMobile) && <span className="truncate">View Store</span>}
                  </span>
                  {(!collapsed || isMobile) && (
                    <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-75" />
                  )}
                </a>
              )}
            </React.Fragment>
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
            className="p-2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors shrink-0"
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
    <div className="admin-shell min-h-screen min-h-[100dvh] flex bg-[#FFFFFF]">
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
        <AdminDrawer id="admin-mobile-navigation" label="Admin navigation" side="left"
          onClose={() => setSidebarOpen(false)}
          className="w-[calc(100vw_-_1.5rem)] max-w-xs bg-[#111111] text-white">
          {sidebarContent(true)}
        </AdminDrawer>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="admin-header sticky top-0 z-30 min-h-[64px] bg-white/95 backdrop-blur-sm border-b border-[#E5E5E5] px-3 sm:px-8 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-1 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg min-h-[44px] min-w-[44px] inline-flex items-center justify-center shrink-0 text-[#111111] hover:bg-[#F7F7F7]"
              aria-label="Open menu"
              aria-expanded={sidebarOpen}
              aria-controls={sidebarOpen ? "admin-mobile-navigation" : undefined}
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="sm:hidden truncate text-sm font-bold text-[#111111]">GENZ Admin</span>
            <span className="text-xs font-semibold text-[#6B6B6B] hidden sm:inline">
              GENZ POSTERS · Private Business Console
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/admin/products/new"
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded-xl bg-[#FFD600] text-[#111111] px-3 py-1.5 text-xs font-semibold hover:bg-[#E6C100] transition-colors"
              aria-label="Add Product"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Add Product</span>
            </Link>
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold border ${
                services.mode === "mock"
                  ? "bg-[#FFFFFF] border-[#E5E5E5] text-[#111111]"
                  : "bg-[#FFD600]/25 border-[#FFD600] text-[#111111]"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  services.mode === "mock" ? "bg-[#FFD600]" : "bg-[#FFD600]/25"
                }`}
              />
              {services.mode === "mock" ? "Demo Mode" : "Firebase Live"}
            </span>
          </div>
        </header>

        <main className="admin-main flex-1 min-w-0 px-3 py-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
