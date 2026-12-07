"use client";

import { MAX_DISH_IMAGE_BYTES, MAX_RAW_DISH_IMAGE_BYTES } from "./menu-utils";

const MAX_LONG_EDGE = 1200;
const TARGET_COMPRESSED_BYTES = 450 * 1024;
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
      // Fall through to <img> decoding if createImageBitmap rejects on this browser.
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

export type CompressedDishImage = {
  file: File;
  width: number;
  height: number;
  originalBytes: number;
  compressedBytes: number;
  format: "webp" | "jpeg";
};

/**
 * Downscales (preserving aspect ratio up to 1200px longest edge), strips EXIF metadata,
 * and compresses a dish photo to WebP (with JPEG fallback) in the browser before upload.
 */
export async function compressDishImage(file: File): Promise<CompressedDishImage> {
  if (file.size <= 0) {
    throw new Error("That file is empty.");
  }
  if (file.size > MAX_RAW_DISH_IMAGE_BYTES) {
    throw new Error("Image is too large. Choose a photo under 12 MB.");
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

    const scale = Math.min(1, MAX_LONG_EDGE / Math.max(w, h));
    const targetW = Math.max(1, Math.round(w * scale));
    const targetH = Math.max(1, Math.round(h * scale));

    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Your browser couldn't prepare that image. Please try again.");
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(decoded.source, 0, 0, w, h, 0, 0, targetW, targetH);

    let blob = await canvasToBlob(canvas, "image/webp", 0.84);
    let format: "webp" | "jpeg" = "webp";

    if (blob && blob.type === "image/webp") {
      for (const q of [0.76, 0.68, 0.58]) {
        if (blob.size <= TARGET_COMPRESSED_BYTES) break;
        const next = await canvasToBlob(canvas, "image/webp", q);
        if (next && next.type === "image/webp") blob = next;
      }
    } else {
      format = "jpeg";
      ctx.globalCompositeOperation = "destination-over";
      ctx.fillStyle = "#faf7f5";
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.globalCompositeOperation = "source-over";

      blob = await canvasToBlob(canvas, "image/jpeg", 0.86);
      for (const q of [0.76, 0.65]) {
        if (!blob || blob.size <= TARGET_COMPRESSED_BYTES) break;
        const next = await canvasToBlob(canvas, "image/jpeg", q);
        if (next) blob = next;
      }
    }

    if (!blob) {
      throw new Error("Couldn't compress that image. Try a different photo.");
    }
    if (blob.size > MAX_DISH_IMAGE_BYTES) {
      throw new Error("Could not compress this image under 2 MB. Try a smaller photo.");
    }

    const compressedFile = new File([blob], format === "webp" ? "dish.webp" : "dish.jpg", {
      type: format === "webp" ? "image/webp" : "image/jpeg",
    });

    return {
      file: compressedFile,
      width: targetW,
      height: targetH,
      originalBytes: file.size,
      compressedBytes: compressedFile.size,
      format,
    };
  } finally {
    decoded.cleanup();
    canvas.width = 0;
    canvas.height = 0;
  }
}

