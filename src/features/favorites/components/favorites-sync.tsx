import { getMyFavoriteIds } from "../data";
import { FavoritesHydrator } from "./favorites-hydrator";

export async function FavoritesSync() {
  const { signedIn, restaurantIds, dishIds } = await getMyFavoriteIds();
  return <FavoritesHydrator signedIn={signedIn} restaurantIds={restaurantIds} dishIds={dishIds} />;
}

