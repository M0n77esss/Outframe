import type { MetadataRoute } from "next";
import { COLLECTIONS } from "@/lib/catalog/collections";
import { getCatalog } from "@/lib/catalog/queries";
import { INFO_PAGES } from "@/lib/content/pages";
import { SITE } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const catalog = await getCatalog();
  const collections = Object.values(COLLECTIONS)
    .filter((c) => c.path !== "/buscar")
    .map((c) => ({
      url: `${SITE.url}${c.path}`,
      changeFrequency: "daily" as const,
      priority: 0.8,
    }));
  const info = [
    ...Object.values(INFO_PAGES).map((p) => `/${p.slug}`),
    "/preguntas-frecuentes",
    "/club",
  ].map((path) => ({
    url: `${SITE.url}${path}`,
    changeFrequency: "monthly" as const,
    priority: 0.4,
  }));
  const products = catalog.map((p) => ({
    url: `${SITE.url}/producto/${p.slug}`,
    lastModified: p.createdAt,
    changeFrequency: "weekly" as const,
    priority: 0.7,
    images: p.images.map((i) => `${SITE.url}${i.url}`),
  }));
  return [
    { url: SITE.url, changeFrequency: "daily", priority: 1 },
    ...collections,
    ...products,
    ...info,
  ];
}
