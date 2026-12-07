import { afterEach, describe, expect, it, vi } from "vitest";
import type { MenuItem, Restaurant } from "@/features/catalog/data";
import {
  absoluteUrl,
  breadcrumbJsonLd,
  dishJsonLd,
  getSiteUrl,
  organizationWebSiteJsonLd,
  restaurantJsonLd,
  safeJsonLd,
} from "@/lib/seo";

const SAMPLE_RESTAURANT: Restaurant = {
  id: "11111111-1111-4111-8111-111111111111",
  slug: "tandoor-and-co",
  name: "Tandoor & Co.",
  description: "Clay-oven classics in Lagos.",
  address: "23 Awolowo Road, Ikoyi, Lagos",
  latitude: 6.4474,
  longitude: 3.4296,
  imageUrl: "https://images.unsplash.com/photo-1585937421612-70a008356fbe",
  currency: "NGN",
};

const SAMPLE_DISH: MenuItem = {
  id: "22222222-2222-4222-8222-222222222222",
  slug: "chicken-mandi",
  name: "Chicken Mandi",
  description: "Spiced grilled chicken with basmati rice.",
  imageUrl: "https://www.themealdb.com/images/media/meals/er4d081765186828.jpg",
  priceKobo: 1230000,
  rating: 4.8,
  reviewCount: 42,
  tags: ["chicken", "spicy"],
  nutrition: { kcal: 640, protein: 38 },
  ingredients: ["Chicken", "Basmati rice"],
  cuisine: "Indian",
  method: ["Roast chicken over embers"],
  sourceUrl: null,
  isAvailable: true,
  categoryId: null,
  options: [],
};

describe("seo origin helpers", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("prefers NEXT_PUBLIC_SITE_URL and falls back cleanly through Vercel URLs", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://eateasy.app/path");
    expect(getSiteUrl()).toBe("https://eateasy.app");
    expect(absoluteUrl("restaurants/tandoor-and-co")).toBe(
      "https://eateasy.app/restaurants/tandoor-and-co",
    );

    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "eat-easy-prod.vercel.app");
    expect(getSiteUrl()).toBe("https://eat-easy-prod.vercel.app");

    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
    vi.stubEnv("VERCEL_URL", "eat-easy-preview.vercel.app");
    expect(getSiteUrl()).toBe("https://eat-easy-preview.vercel.app");

    vi.stubEnv("VERCEL_URL", "");
    expect(getSiteUrl()).toBe("https://eat-easy.vercel.app");

    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://localhost:3000");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "eat-easy-prod.vercel.app");
    vi.stubEnv("VERCEL_URL", "eat-easy-preview.vercel.app");
    vi.stubEnv("VERCEL_ENV", "production");
    expect(getSiteUrl()).toBe("https://eat-easy-prod.vercel.app");

    vi.stubEnv("VERCEL_ENV", "preview");
    expect(getSiteUrl()).toBe("https://eat-easy-preview.vercel.app");
  });

  it("escapes opening angle brackets in serialized JSON-LD", () => {
    const out = safeJsonLd({ name: "Pasta </script><script>alert(1)</script>" });
    expect(out).not.toContain("<");
    expect(out).toContain("\\u003c/script>");
  });
});

describe("structured data builders", () => {
  it("builds Organization + WebSite graph and BreadcrumbList", () => {
    const graph = organizationWebSiteJsonLd();
    expect(graph["@graph"]).toHaveLength(2);
    expect(graph["@graph"][0]?.["@type"]).toBe("Organization");
    expect(graph["@graph"][1]?.["@type"]).toBe("WebSite");

    const crumbs = breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Restaurants", path: "/restaurants" },
    ]);
    expect(crumbs.itemListElement).toHaveLength(2);
    expect(crumbs.itemListElement[1]?.position).toBe(2);
  });

  it("builds Restaurant and Product/MenuItem JSON-LD with currency, stock, and nutrition", () => {
    const rest = restaurantJsonLd(SAMPLE_RESTAURANT, [SAMPLE_DISH]);
    expect(rest["@type"]).toBe("Restaurant");
    expect(rest.servesCuisine).toEqual(["Indian"]);
    expect(rest.aggregateRating?.ratingValue).toBe(4.8);

    const dish = dishJsonLd(SAMPLE_RESTAURANT, SAMPLE_DISH, "From the tandoor");
    const product = dish["@graph"][0] as Record<string, unknown>;
    expect(product["@type"]).toEqual(["Product", "MenuItem"]);
    expect(product.offers).toMatchObject({
      priceCurrency: "NGN",
      price: "12300.00",
      availability: "https://schema.org/InStock",
    });
    expect(product.nutrition).toMatchObject({
      "@type": "NutritionInformation",
      calories: "640 calories",
    });
  });
});

