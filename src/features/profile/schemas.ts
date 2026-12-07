import { z } from "zod";
import { passwordSchema, phoneSchema } from "@/features/auth/schemas";

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
export const MAX_RAW_AVATAR_BYTES = 10 * 1024 * 1024;
export const MAX_ADDRESSES = 10;

export const profileDetailsSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name").max(80, "Use at most 80 characters"),
  phone: phoneSchema
    .transform((v): string | null => v)
    .or(z.literal("").transform((): string | null => null))
    .optional()
    .transform((v) => v ?? null),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    password: passwordSchema,
    confirm: z.string().min(1, "Confirm your new password"),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords don't match" })
  .refine((v) => v.password !== v.currentPassword, { path: ["password"], message: "Choose a different password" });

export const setPasswordSchema = z
  .object({
    password: passwordSchema,
    confirm: z.string().min(1, "Confirm your new password"),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords don't match" });

export const addressSchema = z.object({
  id: z
    .uuid()
    .optional()
    .or(z.literal("").transform(() => undefined)),
  label: z.string().trim().min(1, "Enter a label").max(40, "Use at most 40 characters"),
  line: z
    .string()
    .transform((s) => s.replace(/\s+/g, " ").trim())
    .pipe(z.string().min(3, "Enter a delivery address").max(240, "Use at most 240 characters")),
  isDefault: z
    .union([z.boolean(), z.literal("on"), z.literal("true"), z.literal("false"), z.literal("")])
    .optional()
    .transform((v) => v === true || v === "on" || v === "true"),
  latitude: z.number().finite().min(-90).max(90).nullable().optional(),
  longitude: z.number().finite().min(-180).max(180).nullable().optional(),
});

export type ProfileDetailsInput = z.infer<typeof profileDetailsSchema>;
export type AddressInput = z.infer<typeof addressSchema>;

