import { describe, expect, it } from "vitest";
import {
  BRAND_SHARE_IMAGE_URL,
  getProductShareImageUrl,
  getProductShareUrl,
} from "./share";

describe("public product sharing", () => {
  it("sends recipients to the public store even when sharing from preview", () => {
    const url = new URL(getProductShareUrl("product-123"));
    expect(url.searchParams.get("origin")).toBe("https://saludfelicidad.store");
  });

  it("keeps product identifiers separate from URL parameters", () => {
    const url = new URL(getProductShareUrl("product&origin=invalid"));
    expect(url.searchParams.get("id")).toBe("product&origin=invalid");
    expect(url.searchParams.get("origin")).toBe("https://saludfelicidad.store");
  });

  it("provides one public HTTPS image for every shared product", () => {
    expect(new URL(BRAND_SHARE_IMAGE_URL).origin).toBe("https://saludfelicidad.store");
    expect(getProductShareImageUrl("product-123")).toBe(BRAND_SHARE_IMAGE_URL);
    expect(getProductShareImageUrl("product-456")).toBe(BRAND_SHARE_IMAGE_URL);
  });
});