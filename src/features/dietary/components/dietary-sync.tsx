import { getMyDietaryPreferences } from "../data";
import { DietaryHydrator } from "./dietary-hydrator";

export async function DietarySync() {
  const { signedIn, allergens, dietaryTags } = await getMyDietaryPreferences();
  return <DietaryHydrator signedIn={signedIn} allergens={allergens} dietaryTags={dietaryTags} />;
}

