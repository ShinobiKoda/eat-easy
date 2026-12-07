export type DetectedImage = {
  ext: "jpg" | "png" | "webp";
  contentType: "image/jpeg" | "image/png" | "image/webp";
};

/** Verify image format from file magic bytes rather than trusting the client MIME type. */
export function detectImageType(bytes: Uint8Array): DetectedImage | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: "jpg", contentType: "image/jpeg" };
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { ext: "png", contentType: "image/png" };
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { ext: "webp", contentType: "image/webp" };
  }
  return null;
}

/**
 * Extracts the storage object key only if the URL points inside this user's folder
 * in our own `avatars` bucket (never touches external OAuth avatar URLs).
 */
export function extractAvatarStoragePath(avatarUrl: string | null, userId: string): string | null {
  if (!avatarUrl) return null;
  try {
    const { pathname } = new URL(avatarUrl);
    const prefix = `/storage/v1/object/public/avatars/${userId}/`;
    const idx = pathname.indexOf(prefix);
    if (idx === -1) return null;
    const filename = decodeURIComponent(pathname.slice(idx + prefix.length));
    if (!filename || filename.includes("/") || filename.includes("..")) return null;
    return `${userId}/${filename}`;
  } catch {
    return null;
  }
}

