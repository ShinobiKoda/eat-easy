import "server-only";

import type { Dish } from "@/components/ui/dish-orbit-carousel";
import type { DeckCard } from "@/components/ui/restaurant-deck";
import { getMenu, getRestaurants } from "@/features/catalog/data";
import { formatMoney } from "@/lib/money";

// Free Unsplash photos for the hero; restaurants carry their own cover photos.
const unsplash = (id: string, w = 1600, h = 900) => `https://images.unsplash.com/${id}?w=${w}&h=${h}&fit=crop&auto=format&q=75`;

const FALLBACK_PHOTO = unsplash("photo-1517248135467-4c7edcad34c4");

const ACCENTS = ["#ff7b2c", "#615793", "#f0661a", "#8981ae", "#ffb01d"];
const DISH_ACCENTS = ["#ffb01d", "#c4c0d7", "#ff7b2c", "#8981ae", "#ffd28a", "#ebeaf2"];

export const HERO = {
  background: unsplash("photo-1504674900247-0877df9cc836", 1600, 1000),
  media: unsplash("photo-1555939594-58d7cb561ad1", 1800, 1100),
};

/** Restaurants and their best dishes for the landing page, all from cached catalogue reads. */
export async function getLandingData() {
  const restaurants = await getRestaurants();
  const menus = (await Promise.all(restaurants.map((r) => getMenu(r.slug)))).filter((m) => m !== null);

  const deck: DeckCard[] = menus.map((m, i) => {
    const r = m.restaurant;
    return {
      href: `/restaurants/${r.slug}`,
      name: r.name,
      meta: `${m.items.length} dishes · ${r.address}`,
      summary: r.description ?? `Freshly made dishes from ${r.name}.`,
      image: r.imageUrl ?? FALLBACK_PHOTO,
      accent: ACCENTS[i % ACCENTS.length],
    };
  });

  const seen = new Set<string>();
  const dishes: Dish[] = menus
    .flatMap((m) => m.items.filter((it) => it.isAvailable && it.imageUrl).map((it) => ({ it, r: m.restaurant })))
    .sort((a, b) => b.it.rating - a.it.rating || b.it.reviewCount - a.it.reviewCount)
    .filter(({ it }) => {
      const key = it.imageUrl!.split("?")[0];
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 6)
    .map(({ it, r }, i) => {
      const words = it.name.split(" ");
      const split = Math.max(1, Math.floor(words.length / 2));
      return {
        title: words.length > 1 ? words.slice(0, split).join(" ") : (it.tags[0] ?? "House"),
        subtitle: words.length > 1 ? words.slice(split).join(" ") : it.name,
        label: it.name,
        image: it.imageUrl!,
        alt: it.name,
        rating: it.rating,
        reviews: it.reviewCount,
        restaurant: r.name,
        price: formatMoney(it.priceKobo, r.currency),
        description: it.description ?? `A ${it.tags.slice(0, 2).join(", ").toLowerCase() || "house"} favourite, made fresh when you order.`,
        // Ingredient names only; the full measured list lives in the dish sheet.
        ingredients: it.ingredients.slice(0, 8).map(ingredientName),
        accent: DISH_ACCENTS[i % DISH_ACCENTS.length],
        href: `/restaurants/${r.slug}`,
      };
    });

  const all = menus.flatMap((m) => m.items.filter((it) => it.isAvailable).map((it) => ({ it, r: m.restaurant })));
  const used = new Set<string>();
  const pick = (tags: string[], maxKobo = Infinity) => {
    const hit = all
      .filter(({ it }) => !used.has(it.id) && it.priceKobo <= maxKobo && tags.some((t) => it.tags.includes(t)))
      .sort((a, b) => b.it.rating - a.it.rating || b.it.reviewCount - a.it.reviewCount)[0];
    if (hit) used.add(hit.it.id);
    return hit;
  };
  const moods = [
    { mood: "Bored", emoji: "😐", ask: "I'm bored of my usual. Surprise me, under ₦15k.", tags: ["Spicy"], maxKobo: 1_500_000, why: "Something with a kick you haven't tried yet:" },
    { mood: "Stressed", emoji: "😮‍💨", ask: "Long day. I want comfort food.", tags: ["Comfort", "Pasta"], why: "Warm, filling and zero effort:" },
    { mood: "Post-gym", emoji: "💪", ask: "Just trained. High protein, please.", tags: ["Grill"], why: "Straight off the grill and packed with protein:" },
    { mood: "Celebrating", emoji: "🎉", ask: "Payday! What's the best thing on the menu?", tags: ["Premium"], why: "Treat yourself, this one's top rated:" },
  ].flatMap(({ tags, maxKobo, ...m }) => {
    const hit = pick(tags, maxKobo);
    return hit ? [{ ...m, dish: hit.it.name, restaurant: hit.r.name, price: formatMoney(hit.it.priceKobo, hit.r.currency) }] : [];
  });

  // The ticker shows where the food comes from: "Indian", "Thai", "Jamaican" and so on.
  const cuisines = [...new Set(menus.flatMap((m) => m.items.flatMap((it) => (it.cuisine ? [it.cuisine] : []))))].sort();
  return { deck, dishes, moods, cuisines, restaurantCount: menus.length, avgRating: all.reduce((n, x) => n + x.it.rating, 0) / Math.max(1, all.length), dishCount: menus.reduce((n, m) => n + m.items.length, 0) };
}

/** "3/4 cup soy sauce" -> "Soy sauce": drops the leading quantity and unit. */
function ingredientName(line: string) {
  const name = line
    .replace(/^[\d\s½¼¾⅓⅔/.,-]+/, "")
    .replace(/^(x\s+)?(tbsp|tbs|tsp|cups?|g|kg|ml|l|lb|lbs|oz|pinch|handful|cloves?|slices?|large|medium|small|whole|can|tin|bunch|sprigs?|dash|of)\b\.?\s*/gi, "")
    .trim();
  return name ? name[0].toUpperCase() + name.slice(1) : line;
}
