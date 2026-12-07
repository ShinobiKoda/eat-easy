import { describe, expect, it } from "vitest";
import { detectImageType, extractAvatarStoragePath } from "@/features/profile/avatar-utils";

describe("detectImageType", () => {
  it("detects JPEG from FF D8 FF magic bytes", () => {
    const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00]);
    expect(detectImageType(bytes)).toEqual({ ext: "jpg", contentType: "image/jpeg" });
  });

  it("detects PNG from the 8-byte PNG signature", () => {
    const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    expect(detectImageType(bytes)).toEqual({ ext: "png", contentType: "image/png" });
  });

  it("detects WebP from RIFF...WEBP header", () => {
    const bytes = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]);
    expect(detectImageType(bytes)).toEqual({ ext: "webp", contentType: "image/webp" });
  });

  it("rejects SVG or plain text even if renamed to .png", () => {
    const svg = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'></svg>");
    expect(detectImageType(svg)).toBeNull();
  });
});

describe("extractAvatarStoragePath", () => {
  const userId = "11111111-1111-1111-1111-111111111111";

  it("extracts the relative object key for the user's own avatars bucket URL", () => {
    const url = `https://example.supabase.co/storage/v1/object/public/avatars/${userId}/photo.webp`;
    expect(extractAvatarStoragePath(url, userId)).toBe(`${userId}/photo.webp`);
  });

  it("ignores external OAuth avatar URLs", () => {
    const url = "https://lh3.googleusercontent.com/a/ACg8ocK123456";
    expect(extractAvatarStoragePath(url, userId)).toBeNull();
  });

  it("rejects another user's storage path", () => {
    const other = "22222222-2222-2222-2222-222222222222";
    const url = `https://example.supabase.co/storage/v1/object/public/avatars/${other}/photo.webp`;
    expect(extractAvatarStoragePath(url, userId)).toBeNull();
  });

  it("rejects path traversal inside the filename", () => {
    const url = `https://example.supabase.co/storage/v1/object/public/avatars/${userId}/..%2Fsecret.webp`;
    expect(extractAvatarStoragePath(url, userId)).toBeNull();
  });
});

