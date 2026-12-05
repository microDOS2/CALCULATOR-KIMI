import { describe, expect, it } from "vitest";
import { createDefaultState, decodeState, MAX_SHARE_URL_LENGTH, migrateState } from "@/hooks/useCalculator";
import { buildShareUrl, buildShareUrlFromHash } from "@/lib/share";

describe("share link preparation", () => {
  it("builds a fresh compact link from the current model instead of a stale address", () => {
    const previous = createDefaultState();
    const previousLink = buildShareUrl(previous, "https://example.com/calculator/");
    expect(previousLink.url).not.toBeNull();

    const current = createDefaultState();
    current.skus[0].retailPrice = 91;
    const prepared = buildShareUrl(current, previousLink.url!);

    expect(prepared.error).toBeNull();
    expect(prepared.hash?.startsWith("#d~")).toBe(true);
    expect(new URL(prepared.url!).origin).toBe("https://example.com");
    expect(new URL(prepared.url!).pathname).toBe("/calculator/");
    expect(migrateState(decodeState(new URL(prepared.url!).hash)!).skus[0].retailPrice).toBe(91);
  });

  it("rejects oversized share links instead of returning an older valid URL", () => {
    const oversizedHash = `#d~${"x".repeat(MAX_SHARE_URL_LENGTH)}`;
    const prepared = buildShareUrlFromHash(oversizedHash, "https://example.com/calculator/#d~previous");
    expect(prepared).toEqual({ url: null, hash: null, error: "too-long" });
  });
});
