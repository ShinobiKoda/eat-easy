import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/restaurants", "/help"],
        disallow: [
          "/admin",
          "/staff",
          "/api",
          "/dev",
          "/checkout",
          "/orders",
          "/profile",
          "/favorites",
          "/rewards",
          "/group",
          "/assistant",
          "/home",
          "/auth",
          "/verify",
          "/reset-password",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}

