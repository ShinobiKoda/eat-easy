import { z } from "zod";

export const checkoutInputSchema = z.object({
  restaurantId: z.uuid(),
  items: z
    .array(
      z.object({
        menuItemId: z.uuid(),
        quantity: z.number().int().min(1).max(50),
        optionIds: z.array(z.uuid()).max(20),
      }),
    )
    .min(1, "Your cart is empty")
    .max(50),
  couponCode: z.string().trim().max(32).optional(),
  tipKobo: z.number().int().min(0).max(10_000_000),
  addressId: z.uuid().optional(),
  guestEmail: z.email("Enter a valid email address").max(160).optional(),
  guestName: z.string().trim().max(80).optional(),
  deliveryAddress: z.string().trim().max(300).optional(),
  notes: z.string().trim().max(500).optional(),
  scheduledFor: z.iso.datetime({ offset: true }).optional(),
});

export type CheckoutInput = z.infer<typeof checkoutInputSchema>;

export type Quote = {
  currency: string;
  subtotalKobo: number;
  discountKobo: number;
  taxKobo: number;
  tipKobo: number;
  totalKobo: number;
};
