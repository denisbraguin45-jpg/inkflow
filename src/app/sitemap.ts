import type { MetadataRoute } from "next";
import { appBaseUrl } from "@/lib/baseUrl";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = appBaseUrl();
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "monthly", priority: 1 },
    { url: `${base}/precos`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/solicitar-acesso`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/termos`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/privacidade`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];
}
