import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fitWithin, resizeImage } from "@/components/studio/imageResize";
import { DISPLAY_MAX_SIDE, THUMB_MAX_SIDE } from "@/lib/domain/validation";

/*
 * The resize helper behind PhotoUploader (FR6.4, D5, NFR3). jsdom has no real
 * canvas or image decoding, so createImageBitmap and the canvas are mocked.
 */

let drawn: Array<{ width: number; height: number }> = [];

beforeEach(() => {
  drawn = [];
  vi.stubGlobal(
    "createImageBitmap",
    vi.fn(async () => ({ width: 4032, height: 3024, close: vi.fn() })),
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement) {
    const { width, height } = this;
    return {
      imageSmoothingQuality: "low",
      drawImage: () => drawn.push({ width, height }),
    } as unknown as CanvasRenderingContext2D;
  } as unknown as HTMLCanvasElement["getContext"]);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(function (callback: BlobCallback, type?: string) {
    callback(new Blob([new Uint8Array(1000)], { type: type ?? "image/png" }));
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("photo resize helper (FR6.4, NFR3)", () => {
  it("limits the display copy's long side to 2048 px", async () => {
    const result = await resizeImage(new Blob(["x"], { type: "image/jpeg" }), DISPLAY_MAX_SIDE);
    expect(result).toMatchObject({ width: 2048, height: 1536, type: "image/webp" });
    expect(drawn[0]).toEqual({ width: 2048, height: 1536 });
  });

  it("limits the thumbnail's long side to 480 px", async () => {
    const result = await resizeImage(new Blob(["x"], { type: "image/jpeg" }), THUMB_MAX_SIDE);
    expect(result).toMatchObject({ width: 480, height: 360 });
  });

  it("never enlarges a small photo and keeps portrait proportions", () => {
    expect(fitWithin(300, 200, 480)).toEqual({ width: 300, height: 200 });
    expect(fitWithin(3000, 4000, 2048)).toEqual({ width: 1536, height: 2048 });
  });

  it("falls back to JPEG when the browser cannot encode WebP", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(function (callback: BlobCallback, type?: string) {
      callback(new Blob([new Uint8Array(10)], { type: type === "image/webp" ? "image/png" : (type ?? "image/png") }));
    });
    const result = await resizeImage(new Blob(["x"]), THUMB_MAX_SIDE);
    expect(result.type).toBe("image/jpeg");
  });
});
