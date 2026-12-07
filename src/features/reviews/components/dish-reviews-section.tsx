import { parsePage } from "@/lib/pagination";
import { getDishReviewsPage } from "../data";
import { DishReviewsPanel } from "./dish-reviews-panel";

export async function DishReviewsSection({
  menuItemId,
  dishName,
  restaurantSlug,
  dishSlug,
  searchParams,
}: {
  menuItemId: string;
  dishName: string;
  restaurantSlug: string;
  dishSlug: string;
  searchParams: PageProps<"/restaurants/[slug]/[dish]">["searchParams"];
}) {
  const sp = await searchParams;
  const page = parsePage(sp.reviewsPage);
  const data = await getDishReviewsPage({ menuItemId, page });

  return (
    <DishReviewsPanel
      menuItemId={menuItemId}
      dishName={dishName}
      restaurantSlug={restaurantSlug}
      dishSlug={dishSlug}
      data={data}
    />
  );
}

