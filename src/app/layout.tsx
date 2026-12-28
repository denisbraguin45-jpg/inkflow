import type { Metadata, Viewport } from "next";
import { appBaseUrl } from "@/lib/baseUrl";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(appBaseUrl()),
  title: "INKFLOW — a tatuagem antes da agulha",
  description:
    "Simulador 3D de tatuagem e orçamento para tatuadores. Importe o desenho, veja no corpo, ajuste em centímetros e envie um link interativo para o cliente aprovar.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: { capable: true, title: "INKFLOW", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#0e0d0c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-base text-cream">{children}</body>
    </html>
  );
}
