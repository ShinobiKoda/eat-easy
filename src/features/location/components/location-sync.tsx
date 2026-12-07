import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { LocationHydrator } from "./location-hydrator";

export async function LocationSync() {
  const user = await getCurrentUser();
  if (!user) {
    return <LocationHydrator label={null} line={null} latitude={null} longitude={null} />;
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("addresses")
    .select("label, line, latitude, longitude")
    .eq("user_id", user.id)
    .order("is_default", { ascending: false })
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (
    <LocationHydrator
      label={data?.label ?? null}
      line={data?.line ?? null}
      latitude={data?.latitude ?? null}
      longitude={data?.longitude ?? null}
    />
  );
}

