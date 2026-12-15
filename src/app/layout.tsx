import type { Metadata } from "next";
import "./globals.css";
import { VenueProvider } from "@/context/VenueContext";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "CUE3D POS — Booking Meja Biliar 3D & POS Lounge",
  description:
    "Web App Booking Meja Biliar 3D Interaktif (Three.js), POS Billing Server-Side & Pemesanan FnB In-Table",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-[#fffdf8] text-[#031f39] antialiased">
        <VenueProvider>
          <AppShell>{children}</AppShell>
        </VenueProvider>
      </body>
    </html>
  );
}
