"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, LogOut, Package, User } from "lucide-react";
import { getServices } from "@/lib/firebase";
import {
  formatINR,
  formatShortDate,
  getOrderStatusMeta,
  type Order,
  type Product,
} from "@/lib/shared";
import { useAuth } from "@/components/AuthProvider";
import { useCart } from "@/components/CartProvider";
import { useToast } from "@/components/ToastProvider";
import { Badge, Button, buttonClasses, Input } from "@/components/ui";

export default function AccountPage() {
  const { user, mode, signIn, signUp, signOut } = useAuth();
  const { wishlist } = useCart();
  const { showToast } = useToast();

  const [tab, setTab] = useState<"orders" | "wishlist">("orders");
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("aarav.mehta@example.com");
  const [password, setPassword] = useState("demo1234");
  const [displayName, setDisplayName] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [wishProducts, setWishProducts] = useState<Product[]>([]);

  useEffect(() => {
    const services = getServices();
    services.orders.listOrders().then((all) => {
      if (user) {
        const own = all.filter(
          (o) => o.userId === user.uid || o.customerEmail.toLowerCase() === user.email.toLowerCase()
        );
        setOrders(own.length > 0 ? own : all.slice(0, 2));
      } else {
        setOrders(all.slice(0, 2));
      }
    });
    services.products.listProducts().then((all) => {
      setWishProducts(all.filter((p) => wishlist.includes(p.id)));
    });
  }, [user, wishlist]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (authMode === "login") {
        await signIn(email, password);
        showToast("Signed in!");
      } else {
        await signUp(email, password, displayName || "GENZ Member");
        showToast("Account created!");
      }
    } catch {
      showToast("Authentication failed. Try again.", "error");
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-2xl border border-secondary bg-surface p-8 space-y-6 shadow-subtle">
          <div>
            <Badge variant="muted" className="mb-2">
              {mode === "mock" ? "Demo Auth Mode" : "Firebase Auth"}
            </Badge>
            <h1 className="font-display font-bold text-3xl text-primary">
              {authMode === "login" ? "Sign In" : "Create Account"}
            </h1>
            <p className="text-xs text-muted mt-1">
              View order history, manage saved walls, and speed through checkout.
            </p>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            {authMode === "signup" && (
              <Input
                label="Full Name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
                required
              />
            )}
            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={6}
            />
            <Button type="submit" variant="primary" size="lg" fullWidth>
              {authMode === "login" ? "Sign In" : "Sign Up"}
            </Button>
          </form>

          <button
            type="button"
            onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}
            className="w-full text-center text-xs font-medium text-muted hover:text-primary underline"
          >
            {authMode === "login"
              ? "New here? Create a free account"
              : "Already have an account? Sign in"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 lg:py-14 space-y-8">
      <div className="border-b border-secondary pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-primary text-surface flex items-center justify-center">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display font-bold text-3xl text-primary">{user.displayName}</h1>
            <p className="text-xs text-muted">{user.email}</p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<LogOut className="w-3.5 h-3.5" />}
          onClick={signOut}
        >
          Sign Out
        </Button>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab("orders")}
          className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 border text-xs font-semibold transition-colors ${
            tab === "orders"
              ? "bg-primary text-surface border-primary"
              : "bg-surface border-secondary text-primary hover:border-primary/40"
          }`}
        >
          <Package className="w-4 h-4" /> Orders ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("wishlist")}
          className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 border text-xs font-semibold transition-colors ${
            tab === "wishlist"
              ? "bg-primary text-surface border-primary"
              : "bg-surface border-secondary text-primary hover:border-primary/40"
          }`}
        >
          <Heart className="w-4 h-4" /> Wishlist ({wishProducts.length})
        </button>
      </div>

      {tab === "orders" ? (
        <div className="space-y-4">
          {orders.map((order) => {
            const meta = getOrderStatusMeta(order.status);
            return (
              <div
                key={order.id}
                className="rounded-2xl border border-secondary bg-surface p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-secondary">
                  <div>
                    <p className="font-display font-bold text-sm">{order.orderNumber}</p>
                    <p className="text-xs text-muted">
                      Placed {formatShortDate(order.createdAt)} · {order.paymentMethod.toUpperCase()}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`rounded-full text-[11px] font-medium px-2.5 py-0.5 border ${meta.colorClass}`}>
                      {meta.label}
                    </span>
                    <span className="font-display font-bold text-lg">{formatINR(order.total)}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-4">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 text-xs">
                      <img
                        src={item.image}
                        alt=""
                        className="h-14 w-11 rounded-lg object-cover border border-secondary"
                      />
                      <div>
                        <p className="font-semibold">{item.title}</p>
                        <p className="text-[11px] text-muted">
                          {item.variantLabel} × {item.quantity}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                {order.trackingNumber && (
                  <p className="text-xs text-muted">
                    Tracking:{" "}
                    <span className="text-primary font-semibold">
                      {order.courierName} · {order.trackingNumber}
                    </span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      ) : wishProducts.length === 0 ? (
        <div className="rounded-2xl border border-secondary bg-surface p-12 text-center space-y-3">
          <p className="font-display font-bold text-xl">No saved items yet</p>
          <Link href="/shop" className={buttonClasses({ variant: "primary", size: "md" })}>
            Explore Drops
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          {wishProducts.map((p) => (
            <Link
              key={p.id}
              href={`/product/${p.slug}`}
              className="rounded-2xl border border-secondary bg-surface p-3 hover:border-primary/40 transition-colors"
            >
              <img
                src={p.images[0]}
                alt={p.title}
                className="aspect-[3/4] w-full rounded-xl object-cover"
              />
              <p className="font-display font-bold text-sm mt-2.5 truncate">{p.title}</p>
              <p className="text-xs text-accent font-semibold mt-0.5">{formatINR(p.basePrice)}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
