import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingRoot: process.cwd(),
  serverExternalPackages: ["@prisma/client", "prisma"],
  // Garante que o client e o engine gerados do Prisma entrem no bundle das funções na Vercel.
  outputFileTracingIncludes: {
    "/**/*": ["./src/generated/prisma/**/*"],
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
