import React from "react";
import { AuthProvider } from "@/components/AuthProvider";
import { CartProvider } from "@/components/CartProvider";
import { SettingsProvider } from "@/components/SettingsProvider";
import { ToastProvider } from "@/components/ToastProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { PageTransition } from "@/components/PageTransition";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { readPublicStoreSettingsServer } from "@/lib/server/settingsStore";

export default function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const initialSettings = readPublicStoreSettingsServer();
  return (
    <ToastProvider>
      <SettingsProvider initialSettings={initialSettings}>
        <AuthProvider>
          <CartProvider>
            <div className="min-h-screen flex flex-col bg-background text-primary">
              <Navbar />
              <main className="flex-1 w-full min-w-0">
                <PageTransition>{children}</PageTransition>
              </main>
              <Footer />
              <CartDrawer />
              <WhatsAppButton />
            </div>
          </CartProvider>
        </AuthProvider>
      </SettingsProvider>
    </ToastProvider>
  );
}
