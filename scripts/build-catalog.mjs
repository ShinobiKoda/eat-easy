// Builds supabase/seed.sql from TheMealDB (https://www.themealdb.com, free developer key "1").
//
// The restaurants are invented; the dishes, photos, measured ingredients and methods are
// real recipes from TheMealDB. Prices, ratings and review counts are derived
// deterministically from each recipe's id so the seed is stable between runs.
//
//   node scripts/build-catalog.mjs [cache.json]
//
// Pass a cache file to reuse a previous download (it is written if missing).

import { existsSync, readFileSync, writeFileSync } from "node:fs";

const API = "https://www.themealdb.com/api/json/v1/1";
const cacheFile = process.argv[2];

async function loadMeals() {
  if (cacheFile && existsSync(cacheFile)) return JSON.parse(readFileSync(cacheFile, "utf8"));
  const meals = [];
  for (const letter of "abcdefghijklmnopqrstuvwxyz") {
    for (let attempt = 0; ; attempt++) {
      try {
        const res = await fetch(`${API}/search.php?f=${letter}`);
        meals.push(...((await res.json()).meals ?? []));
        break;
      } catch (err) {
        if (attempt === 2) throw err;
      }
    }
  }
  if (cacheFile) writeFileSync(cacheFile, JSON.stringify(meals));
  return meals;
}

// ---------- helpers ----------

const AREA = {
  India: "Indian", France: "French", "United States": "American", Norway: "Norwegian",
  Netherlands: "Dutch", Argentina: "Argentinian", Venezuela: "Venezuelan", Slovakia: "Slovak",
  Australian: "Australian", Canadian: "Canadian", Uruguayan: "Uruguayan",
};
const cuisineOf = (m) => (m.strArea ? AREA[m.strArea] ?? m.strArea : null);

function hash(s) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0) / 2 ** 32;
}
const between = (id, salt, lo, hi) => lo + hash(id + salt) * (hi - lo);

const slugify = (s) =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const cleanName = (s) => s.replace(/^air fryer\s+/i, "").replace(/\s*\(.*?\)\s*/g, " ").replace(/\s+recipe$/i, "").replace(/\s+/g, " ").trim();
const titleCase = (s) => s.replace(/\b([a-z])/g, (_, c) => c.toUpperCase()).replace(/\b(And|Of|With|In|The|A|Di|De|Al|La|Con)\b/g, (w, _, i) => (i ? w.toLowerCase() : w));

function ingredientsOf(m) {
  const out = [];
  for (let i = 1; i <= 20; i++) {
    const name = (m[`strIngredient${i}`] ?? "").trim();
    if (!name) continue;
    const measure = (m[`strMeasure${i}`] ?? "").trim().replace(/\s+/g, " ");
    out.push({ name, line: measure ? `${measure} ${name.toLowerCase()}` : name });
  }
  return out;
}

function methodOf(m) {
  const lines = (m.strInstructions ?? "")
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(step\s*\d+[:.)]?|\d+[.)]|[-•▢])\s*/i, "").trim())
    .filter((l) => l && !/^(step\s*)?\d+$/i.test(l));
  if (lines.length > 1) return lines;
  // One long paragraph: break it into steps of two sentences each.
  const sentences = (lines[0] ?? "").match(/[^.!?]+[.!?]+(\s|$)/g)?.map((s) => s.trim()) ?? [];
  const steps = [];
  for (let i = 0; i < sentences.length; i += 2) steps.push(sentences.slice(i, i + 2).join(" "));
  return steps;
}

const PANTRY = /^(salt|pepper|black pepper|water|oil|olive oil|vegetable oil|sunflower oil|butter|sugar|caster sugar|flour|plain flour|garlic|onion|onions|eggs?|milk|stock|chicken stock|beef stock|vegetable stock)$/i;
function describe(m, ings) {
  // Ingredients named in the dish come first ("lamb" for Lamb Biryani), then the recipe's order.
  const title = m.strMeal.toLowerCase();
  const mains = ings.map((x) => x.name.toLowerCase()).filter((n) => !PANTRY.test(n))
    .map((n, i) => ({ n, rank: n.split(" ").some((w) => w.length > 3 && title.includes(w)) ? i - 100 : i }))
    .sort((a, b) => a.rank - b.rank).slice(0, 3).map((x) => x.n);
  if (!mains.length) return null;
  const list = mains.length > 1 ? `${mains.slice(0, -1).join(", ")} and ${mains.at(-1)}` : mains[0];
  const cuisine = cuisineOf(m);
  const kind = { Dessert: "dessert", Side: "side", Starter: "starter", Breakfast: "breakfast" }[m.strCategory] ?? "dish";
  return `${list[0].toUpperCase()}${list.slice(1)}${cuisine ? `, in ${/^[AEIOU]/.test(cuisine) ? "an" : "a"} ${cuisine} ${kind}` : ""}. Cooked to order.`;
}

const SPICY = /chil+i|cayenne|jalape|sriracha|scotch bonnet|harissa|gochujang|hot sauce|chipotle|piri|tabasco|curry paste|chilli powder|red pepper flakes|habanero/i;
const COMFORT = /pie|stew|curry|lasagne|lasagna|mac|risotto|casserole|hotpot|pudding|bake|ragu|bolognese|shepherd|cottage|gratin|soup/i;

function tagsOf(m, ings, section) {
  const tags = new Set();
  const cat = m.strCategory;
  if (["Beef", "Chicken", "Lamb", "Pork", "Seafood", "Goat"].includes(cat)) {
    tags.add(cat);
    tags.add("Protein");
  }
  if (["Vegan", "Vegetarian", "Breakfast", "Dessert", "Pasta", "Side", "Starter"].includes(cat)) tags.add(cat);
  if (cuisineOf(m)) tags.add(cuisineOf(m));
  if (ings.some((x) => SPICY.test(x.name))) tags.add("Spicy");
  if (COMFORT.test(m.strMeal) || cat === "Pasta") tags.add("Comfort");
  if (section.premium) tags.add("Premium");
  if (section.grill || /grill|bbq|barbecue|kebab|kofte|tandoori|skewer|steak|jerk/i.test(m.strMeal)) tags.add("Grill");
  return [...tags];
}

// ---------- restaurants ----------

const photo = (id) => `https://images.unsplash.com/${id}?w=1600&h=900&fit=crop&auto=format&q=75`;
const is = (field, ...values) => (m) => values.includes(m[field]);
const and = (...fs) => (m) => fs.every((f) => f(m));
const not = (f) => (m) => !f(m);

const ASIAN = ["Japanese", "Thai", "Vietnamese", "Chinese", "Malaysian", "Filipino"];
const MED = ["Turkish", "Greek", "Moroccan", "Syrian", "Egyptian", "Tunisian", "Algerian", "Saudi Arabian"];
const GRILL_AREAS = ["British", "Jamaican", "American", "United States", "Canadian", "Argentina", "Australian", "Irish", "Uruguayan"];

// Order matters: earlier restaurants claim recipes first, so no dish appears twice.
const RESTAURANTS = [
  {
    slug: "tandoor-and-co", name: "Tandoor & Co.",
    description: "Clay-oven chicken, slow-cooked curries and biryani sealed under pastry. North Indian cooking with a Lagos appetite.",
    address: "23 Awolowo Road, Ikoyi, Lagos", lat: 6.4474, lng: 3.4296, image: photo("photo-1585937421612-70a008356fbe"),
    sections: [
      { name: "From the tandoor", premium: false, grill: true, take: 6, price: [9500, 16500], match: and(is("strArea", "India"), not(is("strCategory", "Vegetarian", "Breakfast"))) },
      { name: "Vegetarian", take: 5, price: [6500, 10500], match: and(is("strArea", "India"), is("strCategory", "Vegetarian", "Breakfast")) },
    ],
    options: [["Garlic naan", 1500], ["Steamed basmati rice", 2000], ["Mango lassi", 2500], ["Extra raita", 800]],
  },
  {
    slug: "nonna-rosa-trattoria", name: "Nonna Rosa Trattoria",
    description: "Fresh pasta rolled every morning, sauces that simmer all afternoon and a tiramisu worth saving room for.",
    address: "14 Admiralty Way, Lekki Phase 1, Lagos", lat: 6.4474, lng: 3.4723, image: photo("photo-1555396273-367ea4eb4db5"),
    sections: [
      { name: "Pasta", take: 7, price: [8500, 14500], match: (m) => m.strCategory === "Pasta" || (m.strArea === "Italian" && /pasta|spaghetti|linguine|lasagn|ravioli|penne|fettuccine|tagliatelle|gnocchi|carbonara|risotto/i.test(m.strMeal)) },
      { name: "Secondi", take: 5, price: [12500, 21000], premium: true, match: and(is("strArea", "Italian"), not(is("strCategory", "Dessert", "Side", "Starter"))) },
      { name: "Dolci", take: 4, price: [4500, 7500], match: and(is("strArea", "Italian"), is("strCategory", "Dessert")) },
    ],
    options: [["Extra parmesan", 1200], ["Garlic bread", 2500], ["Add burrata", 4500]],
  },
  {
    slug: "koji-street-kitchen", name: "Kōji Street Kitchen",
    description: "Pan-Asian street food: Thai curries, Vietnamese noodles, Japanese katsu and wok-fired Chinese classics.",
    address: "7 Ozumba Mbadiwe Avenue, Victoria Island, Lagos", lat: 6.4329, lng: 3.4205, image: photo("photo-1552566626-52f8b828add9"),
    sections: [
      { name: "Bowls and mains", take: 9, price: [8500, 16000], match: and((m) => ASIAN.includes(m.strArea), not(is("strCategory", "Dessert", "Side", "Starter"))) },
      { name: "Small plates", take: 5, price: [4000, 7000], match: and((m) => ASIAN.includes(m.strArea), is("strCategory", "Side", "Starter")) },
      { name: "Sweet", take: 3, price: [3500, 6000], match: and((m) => ASIAN.includes(m.strArea), is("strCategory", "Dessert")) },
    ],
    options: [["Extra jasmine rice", 1500], ["Fried egg", 800], ["Extra chilli oil", 500]],
  },
  {
    slug: "anatolia-grill", name: "Anatolia Grill",
    description: "Charcoal kebabs, mezze for the table and syrup-soaked sweets from Turkey, Greece and North Africa.",
    address: "31 Adeola Odeku Street, Victoria Island, Lagos", lat: 6.4316, lng: 3.4166, image: photo("photo-1590846406792-0adc7f938f1d"),
    sections: [
      { name: "From the grill", grill: true, take: 7, price: [11000, 19500], match: and((m) => MED.includes(m.strArea), is("strCategory", "Lamb", "Beef", "Chicken", "Goat", "Seafood")) },
      { name: "Mezze", take: 6, price: [4000, 8000], match: and((m) => MED.includes(m.strArea), is("strCategory", "Side", "Starter", "Vegetarian", "Vegan", "Miscellaneous", "Breakfast")) },
      { name: "Sweets", take: 4, price: [3500, 6500], match: and((m) => MED.includes(m.strArea), is("strCategory", "Dessert")) },
    ],
    options: [["Warm pide bread", 1500], ["Extra garlic yoghurt", 800], ["Grilled halloumi", 3000]],
  },
  {
    slug: "the-harbour-table", name: "The Harbour Table",
    description: "Seafood straight from the coast: grilled fish, paella, chowder and plenty of lemon.",
    address: "2 Ahmadu Bello Way, Victoria Island, Lagos", lat: 6.4256, lng: 3.4105, image: photo("photo-1414235077428-338989a2e8c0"),
    sections: [
      { name: "From the sea", premium: true, take: 9, price: [13500, 26000], match: and(is("strCategory", "Seafood"), (m) => !!m.strArea) },
      { name: "Starters", take: 4, price: [5000, 8500], match: and(is("strCategory", "Starter"), (m) => !!m.strArea) },
      { name: "Desserts", take: 3, price: [4500, 7000], match: and(is("strCategory", "Dessert"), is("strArea", "Spanish", "Portuguese", "France")) },
    ],
    options: [["Extra lemon butter", 1000], ["Hand-cut chips", 2500], ["Side salad", 2000]],
  },
  {
    slug: "ember-and-oak", name: "Ember & Oak",
    description: "A wood-fired grill house. Steaks, jerk chicken and slow-roast lamb, with proper sides and puddings.",
    address: "5 Isaac John Street, Ikeja GRA, Lagos", lat: 6.5788, lng: 3.3524, image: photo("photo-1544148103-0773bf10d330"),
    sections: [
      { name: "Steaks and grills", premium: true, grill: true, take: 7, price: [14500, 28000], match: and((m) => GRILL_AREAS.includes(m.strArea), is("strCategory", "Beef", "Lamb", "Pork")) },
      { name: "Chicken", take: 5, price: [9500, 15500], match: and((m) => GRILL_AREAS.includes(m.strArea), is("strCategory", "Chicken")) },
      { name: "Sides", take: 5, price: [3000, 5500], match: and((m) => GRILL_AREAS.includes(m.strArea), is("strCategory", "Side")) },
      { name: "Puddings", take: 4, price: [4500, 7500], match: and((m) => GRILL_AREAS.includes(m.strArea), is("strCategory", "Dessert")) },
    ],
    options: [["Peppercorn sauce", 1500], ["Truffle fries", 3500], ["Grilled corn", 2000]],
  },
  {
    slug: "green-fork", name: "Green Fork",
    description: "All-day brunch and plant-forward plates. Shakshuka, pancakes and big vegetable bowls.",
    address: "18 Bourdillon Road, Ikoyi, Lagos", lat: 6.4561, lng: 3.4339, image: photo("photo-1466978913421-dad2ebd01d17"),
    sections: [
      { name: "Brunch", take: 6, price: [6500, 11500], match: and(is("strCategory", "Breakfast"), (m) => !!m.strArea) },
      { name: "Plant plates", take: 8, price: [7500, 12500], match: and(is("strCategory", "Vegan", "Vegetarian"), (m) => !!m.strArea) },
      { name: "Bakes", take: 4, price: [3500, 6000], match: and(is("strCategory", "Dessert"), (m) => !!m.strArea) },
    ],
    options: [["Oat milk", 500], ["Add avocado", 1800], ["Poached egg", 800]],
  },
];

// ---------- build ----------

const q = (s) => (s == null ? "null" : `'${String(s).replace(/'/g, "''")}'`);
const arr = (xs) => `array[${xs.map(q).join(", ")}]::text[]`;
const kobo = (naira) => Math.round(naira / 100) * 100 * 100;

const meals = (await loadMeals())
  .filter((m) => m.strMealThumb && m.strInstructions && cleanName(m.strMeal).length <= 42)
  .sort((a, b) => Number(a.idMeal) - Number(b.idMeal));
const used = new Set();
const out = [
  "-- Catalogue seed generated by scripts/build-catalog.mjs. Do not edit by hand.",
  "-- Restaurants are invented. Dishes, photos, ingredients and methods come from TheMealDB",
  "-- (https://www.themealdb.com). Prices are NGN in kobo.",
  "",
];
let total = 0;

for (const r of RESTAURANTS) {
  out.push(`-- ${r.name}`);
  out.push(`insert into public.restaurants (slug, name, description, address, image_url, latitude, longitude) values (${[r.slug, r.name, r.description, r.address, r.image].map(q).join(", ")}, ${r.lat}, ${r.lng});`);
  const items = [];
  r.sections.forEach((s, si) => {
    out.push(`insert into public.menu_categories (restaurant_id, name, sort_order) select id, ${q(s.name)}, ${si + 1} from public.restaurants where slug = ${q(r.slug)};`);
    const picked = meals
      .filter((m) => !used.has(m.idMeal) && s.match(m))
      .sort((a, b) => hash(a.idMeal + r.slug) - hash(b.idMeal + r.slug))
      .slice(0, s.take);
    for (const m of picked) {
      used.add(m.idMeal);
      items.push({ m, s });
    }
  });

  // The two best-rated dishes in each restaurant are its most popular.
  const rated = items.map((x) => ({ ...x, rating: Math.round(between(x.m.idMeal, "r", 3.9, 4.95) * 10) / 10 }));
  const popular = new Set([...rated].sort((a, b) => b.rating - a.rating).slice(0, 2).map((x) => x.m.idMeal));
  const slugs = new Set();

  for (const { m, s, rating } of rated) {
    const name = titleCase(cleanName(m.strMeal));
    let slug = slugify(name);
    while (slugs.has(slug)) slug += "-2";
    slugs.add(slug);
    const ings = ingredientsOf(m);
    const tags = tagsOf(m, ings, s);
    if (popular.has(m.idMeal)) tags.unshift("Most Popular");
    const price = kobo(between(m.idMeal, "p", s.price[0], s.price[1]));
    const reviews = Math.round(between(m.idMeal, "n", 18, 480));
    const isMain = !/side|starter|small|mezze|dolci|sweet|dessert|pudding|bake/i.test(s.name);
    const values = [
      "r.id", "c.id", q(slug), q(name), q(describe(m, ings)), q(m.strMealThumb), price, rating, reviews,
      arr(tags), "'{}'::jsonb", arr(ings.map((x) => x.line)), q(cuisineOf(m)), arr(methodOf(m)),
      q(`https://www.themealdb.com/meal/${m.idMeal}`),
    ].join(", ");
    const head = `with r as (select id from public.restaurants where slug = ${q(r.slug)}), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = ${q(s.name)})`;
    const insert = `insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients, cuisine, method, source_url)`;
    if (isMain && r.options.length) {
      const opts = r.options.map(([n, p], k) => `(${q(n)}, ${kobo(p)}, ${k})`).join(", ");
      out.push(`${head}, i as (\n  ${insert}\n  select ${values} from r, c returning id\n)\ninsert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ${opts}) as v(name, price, sort);`);
    } else {
      out.push(`${head}\n${insert}\nselect ${values} from r, c;`);
    }
    total++;
  }
  out.push("");
  console.error(`${r.name}: ${items.length} dishes (${r.sections.map((s) => `${s.name} ${items.filter((x) => x.s === s).length}`).join(", ")})`);
}

writeFileSync(new URL("../supabase/seed.sql", import.meta.url), out.join("\n"));
console.error(`wrote supabase/seed.sql: ${RESTAURANTS.length} restaurants, ${total} dishes`);
