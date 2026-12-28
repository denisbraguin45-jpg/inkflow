import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

const CSP = [
  "default-src 'self'",
  // Next.js injeta scripts inline de hidratação; eval só é liberado no modo de desenvolvimento.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingRoot: process.cwd(),
  serverExternalPackages: ["@prisma/client", "prisma"],
  // Garante que o client e o engine gerados do Prisma entrem no bundle das funções na Vercel.
  outputFileTracingIncludes: {
    "/**/*": ["./src/generated/prisma/**/*"],
    // Rotas que leem os modelos prontos do disco (public/tattoos) na Vercel.
    "/api/**/*": ["./src/generated/prisma/**/*", "./public/tattoos/**/*"],
  },
  // Cabeçalhos de segurança e cache para todos os arquivos públicos.
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: CSP },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        ],
      },
      {
        source: "/models/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }],
      },
      {
        source: "/landing/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }],
      },
      {
        source: "/tattoos/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }],
      },
    ];
  },
  // Mantém funcionando links antigos que apontavam para as rotas privadas na raiz.
  async redirects() {
    return [
      { source: "/dashboard", destination: "/app", permanent: false },
      { source: "/projects", destination: "/app/projects", permanent: false },
      { source: "/projects/:id", destination: "/app/projects/:id", permanent: false },
      { source: "/quotes", destination: "/app/quotes", permanent: false },
      { source: "/quotes/:id", destination: "/app/quotes/:id", permanent: false },
      { source: "/clients", destination: "/app/clients", permanent: false },
      { source: "/settings", destination: "/app/settings", permanent: false },
      { source: "/library", destination: "/app/library", permanent: false },
    ];
  },
};

export default nextConfig;
