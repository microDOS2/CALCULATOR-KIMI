import { describe, expect, it } from "vitest";
import LZString from "lz-string";
import {
  createDefaultState,
  decodeState,
  encodeState,
  MAX_SHARE_URL_LENGTH,
  migrateState,
} from "../useCalculator";
import { diffState } from "@/lib/audit";

const roundTrip = (state: ReturnType<typeof createDefaultState>) => {
  const encoded = encodeState(state);
  const decoded = decodeState(encoded);
  expect(decoded).not.toBeNull();
  return migrateState(decoded!);
};

describe("compact calculator links", () => {
  it("round-trips a default state through d~ encoding", () => {
    const state = createDefaultState();
    const encoded = encodeState(state);
    expect(encoded.startsWith("d~")).toBe(true);
    expect(roundTrip(state)).toEqual(migrateState(state));
  });

  it("round-trips changed values and restores omitted top-level defaults", () => {
    const state = createDefaultState();
    state.includeR = true;
    state.includeW = true;
    state.includeD = true;
    state.monthlyVolumes[0].qty = 2500;
    state.order[0].qty = 12;
    state.subscriptionPlans[0].included = true;
    state.subscriptionPlans[0].items[0].packsPerMonth = 3;
    state.thirdPartyCompanies[0].items[0].cost = 99;
    state.shippingRateBrackets[0].cost = 4.25;

    const restored = roundTrip(state);
    expect(restored).toEqual(migrateState(state));
    expect(restored.thirdPartyCompanies[0].items[0].cost).toBe(99);
    expect(restored.shippingRateBrackets[0].cost).toBe(4.25);
    expect(restored.shippingRateBrackets[1]).toEqual(createDefaultState().shippingRateBrackets[1]);
  });

  it("is materially shorter than the previous c~ representation", () => {
    const state = createDefaultState();
    state.includeR = true;
    state.includeW = true;
    state.includeD = true;
    state.subscriptionPlans[0].included = true;
    const legacy = `c~${LZString.compressToBase64(JSON.stringify(state))}`;
    const compact = encodeState(state);
    expect(compact.length).toBeLessThan(legacy.length * 0.8);
    expect(compact.length).toBeLessThan(MAX_SHARE_URL_LENGTH);
  });

  it("continues to decode existing c~ links", () => {
    const state = createDefaultState();
    state.skus[0].name = "Legacy café SKU";
    state.skus[0].retailPrice = 62.75;
    const legacy = `c~${LZString.compressToBase64(JSON.stringify(state))}`;
    expect(decodeState(legacy)).toEqual(state);
    expect(migrateState(decodeState(legacy)!)).toEqual(migrateState(state));
  });

  it("continues to decode legacy base64 links", () => {
    const state = createDefaultState();
    state.skus[0].name = "Legacy café SKU";
    const legacy = btoa(encodeURIComponent(JSON.stringify(state)));
    expect(decodeState(legacy)).toEqual(state);
  });

  it.each(["#d~not-valid", "#c~not-valid", "#not-base64", "#"]) (
    "safely rejects malformed hash %s",
    (hash) => {
      expect(decodeState(hash)).toBeNull();
    },
  );

  it("migrates omitted defaults and legacy channel shipping values", () => {
    const defaults = createDefaultState();
    const partial = {
      schemaVersion: 1,
      skus: defaults.skus,
      ingredients: defaults.ingredients,
      shippingPerPack: 6.5,
    };
    const migrated = migrateState(partial);
    expect(migrated.schemaVersion).toBe(2);
    expect(migrated.shippingPerPackW).toBe(6.5);
    expect(migrated.shippingPerPackD).toBe(6.5);
    expect(migrated.monthlyVolumes).toHaveLength(1);
    expect(migrated.monthlyVolumes[0].qty).toBe(1000);
    expect(migrated.skus).toEqual(defaults.skus);
    expect(migrated.auditLog).toEqual([]);
  });
});

describe("default state values", () => {
  it("has a clear sample retail price of 199.99", () => {
    const state = createDefaultState();
    expect(state.skus[0].retailPrice).toBe(199.99);
  });

  it("keeps all channels inactive by default", () => {
    const state = createDefaultState();
    expect(state.includeR).toBe(false);
    expect(state.includeW).toBe(false);
    expect(state.includeD).toBe(false);
  });

  it("migrates legacy state while preserving custom retailPrice", () => {
    const legacy = {
      schemaVersion: 1,
      skus: [{ ...createDefaultState().skus[0], retailPrice: 89.99 }],
      ingredients: createDefaultState().ingredients,
    };
    const migrated = migrateState(legacy);
    expect(migrated.skus[0].retailPrice).toBe(89.99);
  });
});

describe("nested assumption audit coverage", () => {
  it("records order, subscription-item, commission, and third-party edits", () => {
    const before = createDefaultState();
    const after = structuredClone(before);
    after.order[0].qty = 9;
    after.subscriptionPlans[0].items[0].packsPerMonth = 4;
    after.commissions.sps[0].val = 7;
    after.thirdPartyCompanies[0].items[0].cost = 125;

    const entries = diffState(before, after);
    expect(entries.some((entry) => entry.path === `order.${after.order[0].skuId}.qty`)).toBe(true);
    expect(entries.some((entry) => entry.path.endsWith(".packsPerMonth"))).toBe(true);
    expect(entries.some((entry) => entry.path.endsWith(".val"))).toBe(true);
    expect(entries.some((entry) => entry.path.endsWith(".cost"))).toBe(true);
  });
});
