import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  IMAGE_LIMITS,
  normalizeImageAsset
} from "../../src/assets/image-validation";

describe("image asset normalization", () => {
  it("normalizes uploaded images to a hashed WebP master", async () => {
    const source = await sharp({
      create: {
        width: 20,
        height: 12,
        channels: 4,
        background: "#ee4433"
      }
    })
      .png()
      .toBuffer();

    const normalized = await normalizeImageAsset(source);

    expect(normalized.mime).toBe("image/webp");
    expect(normalized.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(normalized.objectKey).toBe(`assets/${normalized.sha256}.webp`);
    expect(normalized.width).toBe(20);
    expect(normalized.height).toBe(12);
    expect(normalized.bytes.length).toBeGreaterThan(0);
  });

  it("rejects inputs above the configured byte limit", async () => {
    await expect(
      normalizeImageAsset(Buffer.alloc(IMAGE_LIMITS.bytes + 1))
    ).rejects.toThrow("IMAGE_TOO_LARGE");
  });
});
