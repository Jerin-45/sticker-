import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata: Metadata = {
  title: "GENZ POSTERS — Admin Command Center",
  description:
    "Private operations portal for managing posters, stickers, custom requests, and orders.",
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <AdminShell>{children}</AdminShell>
    </div>
  );
}
