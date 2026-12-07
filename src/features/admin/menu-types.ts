export type AdminMenuCategory = {
  id: string;
  restaurant_id: string;
  name: string;
  sort_order: number;
  item_count: number;
};

export type AdminMenuOption = {
  id: string;
  menu_item_id: string;
  name: string;
  price_kobo: number;
  is_available: boolean;
  sort_order: number;
};

export type AdminMenuNutrition = {
  kcal?: number;
  grams?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
};

export type AdminMenuItem = {
  id: string;
  restaurant_id: string;
  category_id: string | null;
  category_name: string | null;
  slug: string;
  name: string;
  description: string | null;
  price_kobo: number;
  is_available: boolean;
  image_url: string | null;
  cuisine: string | null;
  tags: string[];
  ingredients: string[];
  method: string[];
  nutrition: AdminMenuNutrition;
  rating: number;
  review_count: number;
  options: AdminMenuOption[];
};

export type AdminMenuStats = {
  totalDishes: number;
  availableDishes: number;
  soldOutDishes: number;
};

