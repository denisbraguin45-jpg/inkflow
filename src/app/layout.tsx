import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "INKFLOW — a tatuagem antes da agulha",
  description:
    "Simulador 3D de tatuagem e orçamento para tatuadores. Importe o desenho, veja no corpo, ajuste em centímetros e envie um link interativo para o cliente aprovar.",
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
