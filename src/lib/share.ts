import { encodeState, MAX_SHARE_URL_LENGTH } from "@/hooks/useCalculator";
import type { CalculatorState } from "@/types/calculator";

export type ShareLinkPreparation =
  | { url: string; hash: string; error: null }
  | { url: null; hash: null; error: "too-long" | "unavailable" };

export const buildShareUrlFromHash = (hash: string, currentHref: string): ShareLinkPreparation => {
  if (!hash) return { url: null, hash: null, error: "unavailable" };
  if (hash.length > MAX_SHARE_URL_LENGTH) return { url: null, hash: null, error: "too-long" };

  try {
    const url = new URL(currentHref);
    url.hash = hash;
    return { url: url.href, hash, error: null };
  } catch {
    return { url: null, hash: null, error: "unavailable" };
  }
};

export const buildShareUrl = (state: CalculatorState, currentHref: string): ShareLinkPreparation => {
  const encoded = encodeState(state);
  return buildShareUrlFromHash(encoded ? `#${encoded}` : "", currentHref);
};
