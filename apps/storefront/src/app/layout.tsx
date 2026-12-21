import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { CartProvider } from "@/components/CartProvider";
import { SettingsProvider } from "@/components/SettingsProvider";
import { ToastProvider } from "@/components/ToastProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { PageTransition } from "@/components/PageTransition";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { readPublicStoreSettingsServer } from "@/lib/settingsStore";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "GENZ POSTERS — Your Space. Your Vibe.",
  description:
    "Modern editorial wall posters, waterproof die-cut vinyl stickers, curated wall packs, and a live custom print studio. Pan-India express shipping.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const initialSettings = readPublicStoreSettingsServer();
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&family=Space+Grotesk:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col bg-background text-primary">
        <ToastProvider>
          <SettingsProvider initialSettings={initialSettings}>
            <AuthProvider>
              <CartProvider>
                <Navbar />
                <main className="flex-1 w-full min-w-0">
                  <PageTransition>{children}</PageTransition>
                </main>
                <Footer />
                <CartDrawer />
                <WhatsAppButton />
              </CartProvider>
            </AuthProvider>
          </SettingsProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
