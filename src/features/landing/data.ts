import "server-only";

import type { Dish } from "@/components/ui/dish-orbit-carousel";
import type { DeckCard } from "@/components/ui/restaurant-deck";
import { getMenu, getRestaurants } from "@/features/catalog/data";
import { formatMoney } from "@/lib/money";

// Free Unsplash photos used where the catalogue only has logos.
const unsplash = (id: string, w = 1600, h = 900) => `https://images.unsplash.com/${id}?w=${w}&h=${h}&fit=crop&auto=format&q=75`;

const PLACE_PHOTOS = [
  "photo-1517248135467-4c7edcad34c4",
  "photo-1414235077428-338989a2e8c0",
  "photo-1555396273-367ea4eb4db5",
  "photo-1552566626-52f8b828add9",
  "photo-1559339352-11d035aa65de",
];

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
    const tags = [...new Set(m.items.flatMap((it) => it.tags))].filter((t) => t !== "Most Popular").slice(0, 3);
    return {
      href: `/restaurants/${r.slug}`,
      name: r.name,
      meta: `${m.items.length} dishes · ${r.address}`,
      summary: r.description ?? `Freshly made dishes from ${r.name}.`,
      image: unsplash(PLACE_PHOTOS[i % PLACE_PHOTOS.length]),
      tags,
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
        image: it.imageUrl!.replace(/w=\d+&h=\d+/, "w=600&h=600"),
        alt: it.name,
        rating: it.rating,
        reviews: it.reviewCount,
        restaurant: r.name,
        price: formatMoney(it.priceKobo, r.currency),
        description: it.description ?? `A ${it.tags.slice(0, 2).join(", ").toLowerCase() || "house"} favourite, made fresh when you order.`,
        ingredients: it.ingredients,
        accent: DISH_ACCENTS[i % DISH_ACCENTS.length],
        href: `/restaurants/${r.slug}`,
      };
    });

  const all = menus.flatMap((m) => m.items.filter((it) => it.isAvailable).map((it) => ({ it, r: m.restaurant })));
  const pick = (tags: string[]) => all.filter(({ it }) => tags.some((t) => it.tags.includes(t))).sort((a, b) => b.it.rating - a.it.rating)[0];
  const moods = [
    { mood: "Bored", emoji: "😐", ask: "I'm bored of my usual. Surprise me, under ₦15k.", tags: ["Spicy", "Mexican", "Asian"], why: "Something with a kick you haven't tried yet:" },
    { mood: "Stressed", emoji: "😮‍💨", ask: "Long day. I want comfort food.", tags: ["Comfort Food", "Comfort", "Pasta"], why: "Warm, creamy and zero effort:" },
    { mood: "Post-gym", emoji: "💪", ask: "Just trained. High protein, please.", tags: ["Protein", "Healthy", "Grill"], why: "Loaded with protein and still light:" },
    { mood: "Celebrating", emoji: "🎉", ask: "Payday! What's the best thing on the menu?", tags: ["Premium", "Steak"], why: "Treat yourself, this one's top rated:" },
  ].flatMap(({ tags, ...m }) => {
    const hit = pick(tags);
    return hit ? [{ ...m, dish: hit.it.name, restaurant: hit.r.name, price: formatMoney(hit.it.priceKobo, hit.r.currency) }] : [];
  });

  const cuisines = [...new Set(menus.flatMap((m) => m.items.flatMap((it) => it.tags)))].filter((t) => t !== "Most Popular");
  return { deck, dishes, moods, cuisines, restaurantCount: menus.length, avgRating: all.reduce((n, x) => n + x.it.rating, 0) / Math.max(1, all.length), dishCount: menus.reduce((n, m) => n + m.items.length, 0) };
}
