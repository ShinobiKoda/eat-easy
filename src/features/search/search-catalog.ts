import type { CatalogDish, CatalogIndex, Restaurant } from "@/features/catalog/data";
import { paginateMeta } from "@/lib/pagination";

export type SearchKind = "all" | "dishes" | "restaurants";

export type SearchRestaurantHit = Restaurant & {
  cuisines: string[];
};

export type SearchDishHit = CatalogDish & {
  matchReason?: string;
};

export type SearchResponse = {
  query: string;
  type: SearchKind;
  restaurants: SearchRestaurantHit[];
  dishes: SearchDishHit[];
  totalRestaurants: number;
  totalDishes: number;
  page: number;
  pageSize: number;
  totalDishPages: number;
};

const MAX_QUERY_LEN = 80;

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function tokenize(query: string): string[] {
  return normalize(query)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 8);
}

/**
 * Pure search & ranking function over the cached catalog index.
 * Matches restaurants by name, description, address, and served cuisines/tags,
 * and dishes by name, cuisine, tags, ingredients, description, and restaurant.
 */
export function searchCatalog(
  index: CatalogIndex,
  options: {
    query?: string;
    type?: SearchKind;
    page?: number;
    pageSize?: number;
  } = {},
): SearchResponse {
  const query = (options.query ?? "").trim().slice(0, MAX_QUERY_LEN);
  const type: SearchKind = options.type ?? "all";
  const pageSize = Math.min(Math.max(1, Math.floor(options.pageSize ?? 10)), 24);
  const requestedPage = Math.max(1, Math.floor(options.page ?? 1));
  const tokens = tokenize(query);

  // Aggregate served cuisines/tags per restaurant for richer discovery.
  const cuisinesByRestaurant = new Map<string, Set<string>>();
  const tagsByRestaurant = new Map<string, Set<string>>();
  for (const dish of index.allDishes) {
    if (dish.cuisine) {
      let set = cuisinesByRestaurant.get(dish.restaurant.id);
      if (!set) {
        set = new Set();
        cuisinesByRestaurant.set(dish.restaurant.id, set);
      }
      set.add(dish.cuisine);
    }
    if (dish.tags.length > 0) {
      let tset = tagsByRestaurant.get(dish.restaurant.id);
      if (!tset) {
        tset = new Set();
        tagsByRestaurant.set(dish.restaurant.id, tset);
      }
      for (const tag of dish.tags) tset.add(tag);
    }
  }

  let matchedRestaurants: SearchRestaurantHit[] = [];
  let matchedDishes: SearchDishHit[] = [];

  if (tokens.length === 0) {
    matchedRestaurants = index.restaurants.map((r) => ({
      ...r,
      cuisines: [...(cuisinesByRestaurant.get(r.id) ?? [])].slice(0, 3),
    }));

    matchedDishes = [...index.allDishes]
      .filter((d) => d.isAvailable)
      .sort((a, b) => b.reviewCount - a.reviewCount || b.rating - a.rating || a.name.localeCompare(b.name));
  } else {
    const scoredRestaurants: { item: SearchRestaurantHit; score: number }[] = [];
    for (const r of index.restaurants) {
      const nameLower = r.name.toLowerCase();
      const descLower = (r.description ?? "").toLowerCase();
      const addrLower = r.address.toLowerCase();
      const cuisines = [...(cuisinesByRestaurant.get(r.id) ?? [])];
      const tags = [...(tagsByRestaurant.get(r.id) ?? [])];
      const cuisineJoined = cuisines.join(" ").toLowerCase();
      const tagJoined = tags.join(" ").toLowerCase();

      const allMatch = tokens.every(
        (t) =>
          nameLower.includes(t) ||
          descLower.includes(t) ||
          addrLower.includes(t) ||
          cuisineJoined.includes(t) ||
          tagJoined.includes(t),
      );
      if (!allMatch) continue;

      let score = 0;
      const qLower = normalize(query);
      if (nameLower === qLower) score += 120;
      else if (nameLower.startsWith(qLower)) score += 80;
      else if (nameLower.includes(qLower)) score += 55;

      for (const t of tokens) {
        if (nameLower.includes(t)) score += 30;
        else if (cuisineJoined.includes(t) || tagJoined.includes(t)) score += 20;
        else if (addrLower.includes(t) || descLower.includes(t)) score += 12;
      }

      scoredRestaurants.push({
        item: { ...r, cuisines: cuisines.slice(0, 3) },
        score,
      });
    }
    scoredRestaurants.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name));
    matchedRestaurants = scoredRestaurants.map((s) => s.item);

    const scoredDishes: { item: SearchDishHit; score: number }[] = [];
    const qLower = normalize(query);
    for (const d of index.allDishes) {
      const nameLower = d.name.toLowerCase();
      const descLower = (d.description ?? "").toLowerCase();
      const cuisineLower = (d.cuisine ?? "").toLowerCase();
      const restLower = d.restaurant.name.toLowerCase();
      const tagsLower = d.tags.map((t) => t.toLowerCase());
      const ingredientsLower = d.ingredients.map((i) => i.toLowerCase());

      const allMatch = tokens.every(
        (t) =>
          nameLower.includes(t) ||
          cuisineLower.includes(t) ||
          tagsLower.some((tag) => tag.includes(t)) ||
          ingredientsLower.some((ing) => ing.includes(t)) ||
          descLower.includes(t) ||
          restLower.includes(t),
      );
      if (!allMatch) continue;

      let score = d.isAvailable ? 4 : -10;
      let matchReason: string | undefined;

      if (nameLower === qLower) score += 120;
      else if (nameLower.startsWith(qLower)) score += 80;
      else if (nameLower.includes(qLower)) score += 55;

      for (const t of tokens) {
        if (nameLower.includes(t)) {
          score += 36;
          continue;
        }
        if (cuisineLower.includes(t)) {
          score += 26;
          matchReason ??= `${d.cuisine} cuisine`;
          continue;
        }
        const matchedTag = d.tags.find((tag) => tag.toLowerCase().includes(t));
        if (matchedTag) {
          score += 24;
          matchReason ??= `Tagged ${matchedTag}`;
          continue;
        }
        const matchedIngredient = d.ingredients.find((ing) => ing.toLowerCase().includes(t));
        if (matchedIngredient) {
          score += 20;
          matchReason ??= `Ingredient: ${matchedIngredient}`;
          continue;
        }
        if (descLower.includes(t) || restLower.includes(t)) {
          score += 12;
          if (restLower.includes(t)) matchReason ??= `From ${d.restaurant.name}`;
        }
      }

      score += Math.min(5, d.rating);
      scoredDishes.push({
        item: matchReason ? { ...d, matchReason } : { ...d },
        score,
      });
    }

    scoredDishes.sort(
      (a, b) =>
        Number(b.item.isAvailable) - Number(a.item.isAvailable) ||
        b.score - a.score ||
        b.item.reviewCount - a.item.reviewCount ||
        b.item.rating - a.item.rating ||
        a.item.name.localeCompare(b.item.name),
    );
    matchedDishes = scoredDishes.map((s) => s.item);
  }

  const restaurantsOut = type === "dishes" ? [] : type === "all" ? matchedRestaurants.slice(0, 6) : matchedRestaurants;
  const dishesFiltered = type === "restaurants" ? [] : matchedDishes;
  const meta = paginateMeta(dishesFiltered.length, requestedPage, pageSize);

  return {
    query,
    type,
    restaurants: restaurantsOut,
    dishes: dishesFiltered.slice(meta.from, meta.to + 1),
    totalRestaurants: type === "dishes" ? 0 : matchedRestaurants.length,
    totalDishes: dishesFiltered.length,
    page: meta.page,
    pageSize: meta.pageSize,
    totalDishPages: dishesFiltered.length === 0 ? 1 : meta.totalPages,
  };
}
