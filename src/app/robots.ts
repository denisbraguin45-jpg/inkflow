import type { MetadataRoute } from "next";
import { appBaseUrl } from "@/lib/baseUrl";

export default function robots(): MetadataRoute.Robots {
  const base = appBaseUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/app", "/admin", "/q/", "/api/", "/convite/", "/login", "/recuperar-senha"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
