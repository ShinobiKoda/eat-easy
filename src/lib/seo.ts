import type { MenuItem, Restaurant } from "@/features/catalog/data";

export const SITE_NAME = "Eat Easy";
export const DEFAULT_OG_IMAGE = "/og-image.jpg";
export const DEFAULT_TITLE = "Eat Easy — Order What You're Craving, Without the Hassle";
export const DEFAULT_DESCRIPTION =
  "Order from local kitchens in Lagos, get AI-picked dishes and full meal combos tailored to your mood and dietary needs, and earn weekly rewards.";

function normalizeOrigin(raw: string | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    return new URL(withProtocol).origin;
  } catch {
    return null;
  }
}

function isLocalOrigin(origin: string): boolean {
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
}

/**
 * Resolves the canonical public origin for metadata, sitemaps, robots.txt, and JSON-LD.
 * Falls back safely through Vercel env variables to the production host, and ignores
 * localhost NEXT_PUBLIC_SITE_URL values accidentally carried into Vercel deployments.
 */
export function getSiteUrl(): string {
  const explicit = normalizeOrigin(process.env.NEXT_PUBLIC_SITE_URL);
  const usableExplicit =
    explicit && !(process.env.VERCEL === "1" && isLocalOrigin(explicit)) ? explicit : null;
  if (usableExplicit) return usableExplicit;

  const prod = normalizeOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL);
  const preview = normalizeOrigin(process.env.VERCEL_URL);
  if (process.env.VERCEL_ENV === "preview" && preview) return preview;

  return prod ?? preview ?? "https://eat-easy.vercel.app";
}

export function absoluteUrl(path: string): string {
  const base = getSiteUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return new URL(normalizedPath, base).toString();
}

export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function organizationWebSiteJsonLd() {
  const url = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${url}/#organization`,
        name: SITE_NAME,
        url,
        logo: absoluteUrl("/favicon.png"),
        email: "support@eateasy.app",
        areaServed: {
          "@type": "City",
          name: "Lagos",
        },
      },
      {
        "@type": "WebSite",
        "@id": `${url}/#website`,
        url,
        name: SITE_NAME,
        description: DEFAULT_DESCRIPTION,
        publisher: { "@id": `${url}/#organization` },
      },
    ],
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function restaurantJsonLd(restaurant: Restaurant, items: MenuItem[]) {
  const cuisines = [...new Set(items.flatMap((i) => (i.cuisine ? [i.cuisine] : [])))];
  const rated = items.filter((i) => i.reviewCount > 0 && i.rating > 0);
  const totalReviews = rated.reduce((sum, i) => sum + i.reviewCount, 0);
  const avgRating =
    rated.length > 0
      ? Number((rated.reduce((sum, i) => sum + i.rating, 0) / rated.length).toFixed(1))
      : null;

  return {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: restaurant.name,
    description: restaurant.description ?? undefined,
    url: absoluteUrl(`/restaurants/${restaurant.slug}`),
    hasMenu: absoluteUrl(`/restaurants/${restaurant.slug}`),
    image: restaurant.imageUrl ?? absoluteUrl(DEFAULT_OG_IMAGE),
    address: {
      "@type": "PostalAddress",
      streetAddress: restaurant.address,
      addressLocality: "Lagos",
      addressCountry: "NG",
    },
    ...(restaurant.latitude !== null && restaurant.longitude !== null
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: restaurant.latitude,
            longitude: restaurant.longitude,
          },
        }
      : {}),
    ...(cuisines.length > 0 ? { servesCuisine: cuisines } : {}),
    ...(avgRating !== null && totalReviews > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: avgRating,
            reviewCount: totalReviews,
          },
        }
      : {}),
  };
}

export function dishJsonLd(restaurant: Restaurant, item: MenuItem, categoryName: string | null) {
  const dishPath = `/restaurants/${restaurant.slug}/${item.slug}`;
  const dishUrl = absoluteUrl(dishPath);
  const majorPrice = (item.priceKobo / 100).toFixed(2);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Product", "MenuItem"],
        name: item.name,
        description:
          item.description ??
          `${item.name} prepared fresh by ${restaurant.name} in Lagos.${categoryName ? ` Category: ${categoryName}.` : ""}`,
        image: item.imageUrl ?? restaurant.imageUrl ?? absoluteUrl(DEFAULT_OG_IMAGE),
        url: dishUrl,
        ...(categoryName ? { category: categoryName } : {}),
        brand: {
          "@type": "Restaurant",
          name: restaurant.name,
          url: absoluteUrl(`/restaurants/${restaurant.slug}`),
        },
        offers: {
          "@type": "Offer",
          priceCurrency: restaurant.currency,
          price: majorPrice,
          availability: item.isAvailable
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock",
          url: dishUrl,
        },
        ...(item.reviewCount > 0 && item.rating > 0
          ? {
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: Number(item.rating.toFixed(1)),
                reviewCount: item.reviewCount,
              },
            }
          : {}),
        ...(typeof item.nutrition.kcal === "number"
          ? {
              nutrition: {
                "@type": "NutritionInformation",
                calories: `${item.nutrition.kcal} calories`,
                ...(typeof item.nutrition.protein === "number"
                  ? { proteinContent: `${item.nutrition.protein} g` }
                  : {}),
                ...(typeof item.nutrition.carbs === "number"
                  ? { carbohydrateContent: `${item.nutrition.carbs} g` }
                  : {}),
                ...(typeof item.nutrition.fat === "number"
                  ? { fatContent: `${item.nutrition.fat} g` }
                  : {}),
              },
            }
          : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Restaurants", item: absoluteUrl("/restaurants") },
          {
            "@type": "ListItem",
            position: 3,
            name: restaurant.name,
            item: absoluteUrl(`/restaurants/${restaurant.slug}`),
          },
          { "@type": "ListItem", position: 4, name: item.name, item: dishUrl },
        ],
      },
    ],
  };
}

