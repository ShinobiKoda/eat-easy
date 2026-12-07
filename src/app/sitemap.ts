import type { MetadataRoute } from "next";
import { getSitemapCatalog } from "@/features/catalog/data";
import { absoluteUrl } from "@/lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl("/"),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: absoluteUrl("/restaurants"),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/help"),
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  try {
    const restaurants = await getSitemapCatalog();
    for (const r of restaurants) {
      entries.push({
        url: absoluteUrl(`/restaurants/${r.slug}`),
        lastModified: new Date(r.updatedAt),
        changeFrequency: "daily",
        priority: 0.8,
      });
      for (const dish of r.dishes) {
        entries.push({
          url: absoluteUrl(`/restaurants/${r.slug}/${dish.slug}`),
          lastModified: new Date(dish.updatedAt),
          changeFrequency: "weekly",
          priority: 0.7,
        });
      }
    }
  } catch (err) {
    // Allow isolated builds without DB connectivity to still emit core public routes.
    console.warn("[sitemap] failed to load dynamic catalog entries", err);
  }

  return entries;
}

