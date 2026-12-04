import { MAX_UPLOAD_BYTES } from "@/lib/domain/validation";

/*
 * Browser-side photo preparation (D5, FR6.4, NFR3): every photo is resized
 * to a display copy (longest side 2048 px) and a thumbnail (480 px) before
 * upload, encoded as WebP (or JPEG where WebP encoding is unavailable).
 */

export interface Size {
  width: number;
  height: number;
}

/** Scales a size so its longest side is at most `maxSide`; never enlarges. */
export function fitWithin(width: number, height: number, maxSide: number): Size {
  const longest = Math.max(width, height);
  if (longest <= maxSide || longest === 0) return { width, height };
  const scale = maxSide / longest;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export interface ResizedImage extends Size {
  blob: Blob;
  type: "image/webp" | "image/jpeg";
}

type AnyCanvas = HTMLCanvasElement | OffscreenCanvas;

function makeCanvas({ width, height }: Size): AnyCanvas {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(width, height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

async function encode(canvas: AnyCanvas, type: string, quality: number): Promise<Blob> {
  if ("convertToBlob" in canvas) return canvas.convertToBlob({ type, quality });
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The browser could not encode the image."))), type, quality);
  });
}

/** Encodes as WebP when the browser can, else JPEG; lowers quality until it fits the upload cap. */
async function encodeWithinCap(canvas: AnyCanvas): Promise<{ blob: Blob; type: "image/webp" | "image/jpeg" }> {
  let type: "image/webp" | "image/jpeg" = "image/webp";
  for (const quality of [0.86, 0.75, 0.62, 0.5]) {
    let blob = await encode(canvas, type, quality);
    if (blob.type !== "image/webp") {
      type = "image/jpeg";
      blob = await encode(canvas, type, quality);
    }
    if (blob.size <= MAX_UPLOAD_BYTES * 0.95) return { blob, type };
  }
  throw new Error("The photo is still larger than 4 MB after resizing.");
}

/** Resizes an image file so its longest side is at most `maxSide` pixels. */
export async function resizeImage(file: Blob, maxSide: number): Promise<ResizedImage> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const size = fitWithin(bitmap.width, bitmap.height, maxSide);
    const canvas = makeCanvas(size);
    const context = canvas.getContext("2d") as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
    if (!context) throw new Error("The browser could not prepare the image.");
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, size.width, size.height);
    const { blob, type } = await encodeWithinCap(canvas);
    return { blob, type, ...size };
  } finally {
    bitmap.close();
  }
}

/** Camera date of a photo as "YYYY-MM-DD" plus an ISO timestamp, or null (FR6.4). */
export async function readTakenAt(file: Blob): Promise<{ date: string; iso: string } | null> {
  try {
    const exifr = (await import("exifr")).default;
    const data = (await exifr.parse(file, ["DateTimeOriginal", "CreateDate"])) as
      | { DateTimeOriginal?: Date; CreateDate?: Date }
      | undefined;
    const taken = data?.DateTimeOriginal ?? data?.CreateDate;
    if (!(taken instanceof Date) || Number.isNaN(taken.getTime())) return null;
    const pad = (n: number) => String(n).padStart(2, "0");
    return {
      date: `${taken.getFullYear()}-${pad(taken.getMonth() + 1)}-${pad(taken.getDate())}`,
      iso: taken.toISOString(),
    };
  } catch (error) {
    // A photo without readable camera data is normal; the date is simply not pre-filled.
    console.info("No camera date could be read from the photo.", error);
    return null;
  }
}
