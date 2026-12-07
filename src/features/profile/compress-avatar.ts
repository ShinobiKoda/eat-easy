"use client";

import { MAX_AVATAR_BYTES, MAX_RAW_AVATAR_BYTES } from "./schemas";

const TARGET_SIZE = 512;
const TARGET_COMPRESSED_BYTES = 250 * 1024;
const MAX_PIXELS = 50_000_000;
const ALLOWED_MIME = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);

type DecodedSource = {
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
};

async function decodeImage(file: File): Promise<DecodedSource> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fall through to <img> decoding if createImageBitmap rejects or fails on this browser.
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("decode_failed"));
      el.src = objectUrl;
    });
    return {
      source: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), type, quality));
}

/**
 * Center-crops, downscales (max 512x512), strips EXIF metadata, and compresses an avatar
 * image to WebP (with JPEG fallback) in the browser before upload.
 */
export async function compressAvatar(file: File): Promise<File> {
  if (file.size <= 0) {
    throw new Error("That file is empty.");
  }
  if (file.size > MAX_RAW_AVATAR_BYTES) {
    throw new Error("Image is too large. Choose a photo under 10 MB.");
  }
  if (file.type && !ALLOWED_MIME.has(file.type.toLowerCase())) {
    throw new Error("Please choose a JPEG, PNG, or WebP photo.");
  }

  let decoded: DecodedSource;
  try {
    decoded = await decodeImage(file);
  } catch {
    throw new Error("Couldn't read that image. Try a JPEG, PNG, or WebP photo.");
  }

  const canvas = document.createElement("canvas");
  try {
    const { width: w, height: h } = decoded;
    if (w <= 0 || h <= 0 || w * h > MAX_PIXELS) {
      throw new Error("Couldn't read that image. Try a smaller JPEG, PNG, or WebP photo.");
    }

    const side = Math.min(w, h);
    const sx = Math.floor((w - side) / 2);
    const sy = Math.floor((h - side) / 2);
    const target = Math.min(TARGET_SIZE, side);

    canvas.width = target;
    canvas.height = target;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Your browser couldn't prepare that image. Please try again.");
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(decoded.source, sx, sy, side, side, 0, 0, target, target);

    // Prefer WebP (supports transparency + smallest payload).
    let blob = await canvasToBlob(canvas, "image/webp", 0.82);
    let format: "webp" | "jpeg" = "webp";

    if (blob && blob.type === "image/webp") {
      for (const q of [0.72, 0.6]) {
        if (blob.size <= TARGET_COMPRESSED_BYTES) break;
        const next = await canvasToBlob(canvas, "image/webp", q);
        if (next && next.type === "image/webp") blob = next;
      }
    } else {
      // Browsers without WebP canvas encoding silently return PNG; re-draw over a neutral background for JPEG.
      format = "jpeg";
      ctx.globalCompositeOperation = "destination-over";
      ctx.fillStyle = "#f4f4f6";
      ctx.fillRect(0, 0, target, target);
      ctx.globalCompositeOperation = "source-over";

      blob = await canvasToBlob(canvas, "image/jpeg", 0.85);
      for (const q of [0.75, 0.62]) {
        if (!blob || blob.size <= TARGET_COMPRESSED_BYTES) break;
        const next = await canvasToBlob(canvas, "image/jpeg", q);
        if (next) blob = next;
      }
    }

    if (!blob) {
      throw new Error("Couldn't compress that image. Try a different photo.");
    }
    if (blob.size > MAX_AVATAR_BYTES) {
      throw new Error("Could not compress this image under 2 MB. Try a different photo.");
    }

    return new File([blob], format === "webp" ? "avatar.webp" : "avatar.jpg", {
      type: format === "webp" ? "image/webp" : "image/jpeg",
    });
  } finally {
    decoded.cleanup();
    canvas.width = 0;
    canvas.height = 0;
  }
}

