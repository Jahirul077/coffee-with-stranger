import type { GeoPoint, Locale } from "@/types/coffee";

export const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB input before compression
export const MAX_PHOTOS = 12;
export const RECOMMENDED_MIN_PHOTOS = 10;

/**
 * Strips control characters and trims length to keep profile text safe & clean.
 */
export function sanitizeText(raw: string, maxLength: number): string {
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

/**
 * Validates image MIME type and size before client-side processing.
 */
export function validateImageFile(
  file: File,
  locale: Locale
): { ok: true } | { ok: false; error: string } {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return {
      ok: false,
      error:
        locale === "bn"
          ? "শুধু JPG, PNG বা WEBP ছবি আপলোড করা যাবে।"
          : "Only JPG, PNG, or WEBP images are allowed.",
    };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return {
      ok: false,
      error:
        locale === "bn"
          ? "ছবির সাইজ ৮ MB এর কম হতে হবে।"
          : "Each image must be smaller than 8 MB.",
    };
  }
  return { ok: true };
}

/**
 * Compresses image and RE-ENCODES through HTML5 Canvas.
 * Security benefit: completely strips EXIF metadata (including GPS coordinates,
 * device model, and capture timestamp) before storing or sharing the photo.
 */
export async function compressAndStripExif(
  file: File,
  maxDimension = 900,
  quality = 0.78
): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Failed to decode image"));
    image.src = dataUrl;
  });

  let { width, height } = img;
  if (width > height && width > maxDimension) {
    height = Math.round((height * maxDimension) / width);
    width = maxDimension;
  } else if (height >= width && height > maxDimension) {
    width = Math.round((width * maxDimension) / height);
    height = maxDimension;
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas context unavailable");
  }
  ctx.drawImage(img, 0, 0, width, height);

  // Re-encoding to JPEG strips all EXIF, IPTC, XMP metadata chunks
  return canvas.toDataURL("image/jpeg", quality);
}

/**
 * Creates a safe shareable emergency / trusted-contact meetup message.
 */
export function buildSafetyShareText(params: {
  locale: Locale;
  myName: string;
  peerName: string;
  myLocation: GeoPoint;
  cafeName?: string;
}): string {
  const mapUrl = `https://www.google.com/maps?q=${params.myLocation.lat.toFixed(5)},${params.myLocation.lng.toFixed(5)}`;
  if (params.locale === "bn") {
    return [
      `☕ Coffee with Stranger — সেফটি আপডেট`,
      `আমি (${params.myName}) এখন ${params.peerName}-এর সাথে কফি মিটআপে যাচ্ছি।`,
      params.cafeName ? `নির্বাচিত ক্যাফে: ${params.cafeName}` : null,
      `আমার লাইভ লোকেশন: ${mapUrl}`,
    ]
      .filter(Boolean)
      .join("\n");
  }
  return [
    `☕ Coffee with Stranger — Safety Check-in`,
    `I (${params.myName}) am heading to a coffee meetup with ${params.peerName}.`,
    params.cafeName ? `Suggested café: ${params.cafeName}` : null,
    `My current location: ${mapUrl}`,
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * Generates a cryptographically strong short ID when Web Crypto is available.
 */
export function safeId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Validates external image URLs to prevent javascript: or data: abuse from unknown inputs.
 */
export function isSafeImageUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith("data:image/jpeg;base64,") || url.startsWith("data:image/png;base64,") || url.startsWith("data:image/webp;base64,")) {
    return true;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
