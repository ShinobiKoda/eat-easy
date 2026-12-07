import { describe, expect, it } from "vitest";
import { checkoutInputSchema } from "@/features/checkout/schemas";
import {
  findGuestOrderToken,
  isValidGuestTokenFormat,
  MAX_GUEST_ORDER_GRANTS,
  parseGuestOrdersCookie,
  serializeGuestOrdersCookie,
  upsertGuestOrderGrant,
} from "@/lib/guest-utils";

const ORDER_1 = "11111111-1111-4111-8111-111111111111";
const ORDER_2 = "22222222-2222-4222-8222-222222222222";
const TOKEN_1 = "AbCdEfGhIjKlMnOpQrStUvWxYz012345";
const TOKEN_2 = "ZyXwVuTsRqPoNmLkJiHgFeDcBa987654";

describe("guest order token cookie helpers", () => {
  it("validates token formats safely", () => {
    expect(isValidGuestTokenFormat(TOKEN_1)).toBe(true);
    expect(isValidGuestTokenFormat("too-short")).toBe(false);
    expect(isValidGuestTokenFormat("contains invalid chars!")).toBe(false);
    expect(isValidGuestTokenFormat(undefined)).toBe(false);
  });

  it("parses valid entries while dropping malformed or duplicate grants", () => {
    const raw = JSON.stringify([
      { id: ORDER_1, token: TOKEN_1 },
      { id: "not-a-uuid", token: TOKEN_1 },
      { id: ORDER_2, token: "bad" },
      { id: ORDER_1, token: TOKEN_2 },
      { id: ORDER_2, token: TOKEN_2 },
    ]);

    expect(parseGuestOrdersCookie(raw)).toEqual([
      { id: ORDER_1, token: TOKEN_1 },
      { id: ORDER_2, token: TOKEN_2 },
    ]);
    expect(parseGuestOrdersCookie("not json")).toEqual([]);
  });

  it("upserts grants newest-first, caps length, and finds matching tokens", () => {
    let grants = upsertGuestOrderGrant([], { id: ORDER_1, token: TOKEN_1 });
    grants = upsertGuestOrderGrant(grants, { id: ORDER_2, token: TOKEN_2 });
    expect(findGuestOrderToken(grants, ORDER_1)).toBe(TOKEN_1);
    expect(findGuestOrderToken(grants, ORDER_2)).toBe(TOKEN_2);

    // Updating existing order moves it to front cleanly without duplicating.
    grants = upsertGuestOrderGrant(grants, { id: ORDER_1, token: TOKEN_2 });
    expect(grants).toEqual([
      { id: ORDER_1, token: TOKEN_2 },
      { id: ORDER_2, token: TOKEN_2 },
    ]);

    for (let i = 0; i < MAX_GUEST_ORDER_GRANTS + 5; i++) {
      const hex = i.toString(16).padStart(12, "0");
      grants = upsertGuestOrderGrant(grants, {
        id: `33333333-3333-4333-8333-${hex}`,
        token: `token_value_${i.toString().padStart(12, "0")}`,
      });
    }
    expect(grants).toHaveLength(MAX_GUEST_ORDER_GRANTS);

    const roundTrip = parseGuestOrdersCookie(serializeGuestOrdersCookie(grants));
    expect(roundTrip).toEqual(grants);
  });
});

describe("checkoutInputSchema guest fields", () => {
  it("accepts valid guest email, name, and manual delivery address", () => {
    const res = checkoutInputSchema.safeParse({
      restaurantId: ORDER_1,
      items: [{ menuItemId: ORDER_2, quantity: 1, optionIds: [] }],
      tipKobo: 0,
      guestEmail: "visitor@example.com",
      guestName: "Ada Visitor",
      deliveryAddress: "14 Admiralty Way, Lekki Phase 1",
    });
    expect(res.success).toBe(true);
  });

  it("rejects invalid guest email addresses", () => {
    const res = checkoutInputSchema.safeParse({
      restaurantId: ORDER_1,
      items: [{ menuItemId: ORDER_2, quantity: 1, optionIds: [] }],
      tipKobo: 0,
      guestEmail: "invalid-email",
    });
    expect(res.success).toBe(false);
  });
});

