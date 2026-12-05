import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import type {
  CalculatorState,
  SKU,
  Ingredient,
  PackagingLayer,
  OverheadItem,
  CommissionState,
  ThirdPartyCompany,
  Scenario,
  OverrideEntry,
  MarketingEmployee,
  MarketingExpense,
  ShippingEmployee,
  ShippingMaterial,
} from "@/types/calculator";
import { calculate, createDefaultPackaging } from "@/lib/calculator";
import { useSensitivity } from "./useSensitivity";
import { useUndoRedo } from "./useUndoRedo";
import { diffState, createAuditEntry, trimAuditLog } from "@/lib/audit";
import JSONCrush from "jsoncrush";
import LZString from "lz-string";

let uidCounter = 0;
const uid = () => `u${++uidCounter}`;

const AUTOSAVE_KEY = "channel_calc_autosave_v10";

const defaultThirdPartyCompanies: ThirdPartyCompany[] = [
  {
    name: "Sales Company",
    included: false,
    items: [
      "Sales Strategy Development", "Territory & Channel Mapping", "Prospecting & Lead Generation",
      "CRM Setup & Management", "Pipeline Management", "Sales Collateral Creation",
      "Sales Training & Coaching", "Sales Call Execution", "Trade Show Representation",
      "Distributor & Retailer Outreach", "Key Account Management", "Sales Order Processing",
      "Negotiation & Contract Closing", "Commission on Sales", "Sales Performance Reporting",
      "Wholesale Account Setup Fees", "Retail Buyer Introductions", "Customer Relationship Mgmt",
      "Merchandising & Display Setup", "Sampling & Demo Programs", "Incentive Program Mgmt",
      "Channel Conflict Resolution", "Market Feedback Reporting", "Sales Forecasting",
      "Customer Onboarding & Education"
    ].map((name) => ({ name, cost: 0 })),
  },
  {
    name: "Operations Company",
    included: false,
    items: [
      "Operations Strategy Development", "SOP Creation & Documentation", "Workflow Optimization",
      "Process Automation & Tech", "KPI Dashboard Setup", "Supply Chain Management",
      "Vendor Contract Negotiation", "Inventory Oversight", "Freight & Shipping Coordination",
      "Procurement & Purchasing", "Quality Control Audits", "Risk & Compliance Oversight",
      "Facility & Equipment Management", "Workforce Scheduling", "Safety & OSHA Programs",
      "Lean / Cost Reduction", "Returns & Reverse Logistics", "ERP/CRM/WMS Integration",
      "Customer Service Oversight", "Performance Tracking Reports", "Multi-Channel Ops Alignment",
      "Training & Onboarding", "IT Infrastructure Support", "Project Management Services",
      "Crisis & Contingency Planning"
    ].map((name) => ({ name, cost: 0 })),
  },
  {
    name: "Fulfillment Company",
    included: false,
    items: [
      "Inbound Receiving Fees", "SKU Setup Fees", "Quality Control on Receipt",
      "Pallet Breakdown / Sorting", "Storage Fees (pallet/bin)", "Climate-Controlled Storage",
      "Long-Term Storage Fees", "Pick Fees (per item)", "Pack Fees (per order)",
      "Packaging Materials", "Custom Packaging / Branded Boxes", "Kitting & Assembly",
      "Shipping Label Fees", "Carrier Postage (pass-through)", "Freight Coordination (LTL/FTL)",
      "International Shipping Docs", "Returns Processing Fees", "Rework / Relabeling",
      "Lot & Expiration Tracking", "Subscription Box Assembly", "Account Management Fee",
      "Tech Integration Fee", "Inventory Cycle Counting", "Disposal / Liquidation Fees",
      "Rush Order / Priority Handling"
    ].map((name) => ({ name, cost: 0 })),
  },
  {
    name: "Business Management Company",
    included: false,
    items: [
      "Business Strategy Development", "Market & Channel Planning", "Fractional CEO/COO Advisory",
      "OKRs & Roadmap Development", "Financial Modeling & Forecasting", "Budget Development & Oversight",
      "Profitability & Margin Analysis", "Fundraising & Investor Support", "Governance & Board Reporting",
      "Risk & Compliance Oversight", "Contract & Legal Coordination", "Licensing & Regulatory Filing",
      "Vendor Oversight & Coordination", "Cross-System Integration", "HR & Org Design",
      "Compensation & Incentive Planning", "Executive Recruiting Support", "Performance Management Systems",
      "Capital Allocation Strategy", "Strategic Partnership Dev.", "Channel Performance Reviews",
      "Quarterly Business Reviews", "KPI Dashboard Reporting", "Scenario Planning & Stress Tests",
      "Crisis & Contingency Mgmt"
    ].map((name) => ({ name, cost: 0 })),
  },
  {
    name: "Marketing Company",
    included: false,
    items: [
      "Marketing Strategy Development", "Brand Identity & Guidelines", "Logo & Visual Design",
      "Content Writing (blogs, copy)", "Photography (product, lifestyle)", "Video Production",
      "Graphic Design (ads, infographics)", "Paid Media Management", "Ad Spend (pass-through)",
      "Conversion Rate Optimization", "Website & Landing Page Design", "Search Engine Optimization (SEO)",
      "Social Media Management", "Influencer & Affiliate Mgmt", "Email Marketing Campaigns",
      "Marketing Automation (HubSpot, etc.)", "PR & Media Outreach", "Event Marketing (launch, pop-ups)",
      "Sponsorship Management", "Analytics Dashboards & Reporting", "Customer Segmentation & Personas",
      "Market Research & Competitor Analysis", "Product Launch Campaigns", "Creative Direction (tone/look/feel)",
      "Crisis Communication & Reputation"
    ].map((name) => ({ name, cost: 0 })),
  },
];

export const createDefaultState = (): CalculatorState => {
  const skuId1 = uid();
  return {
    schemaVersion: 2,
    unitSystem: 'mg' as const,
    skus: [
      {
        id: skuId1,
        name: "SKU-A",
        unitsPerPack: 10,
        retailPrice: 199.99,
        mixR: 100,
        mixW: 0,
        mixD: 0,
        packaging: createDefaultPackaging(),
      },
    ],
    order: [{ skuId: skuId1, qty: 1 }],
    ingredients: [
      { id: uid(), name: "Ingredient 1", mgPerUnit: 2, costPerMg: 0.7, supplierPaymentDays: 30, moqTiers: [] },
      { id: uid(), name: "Ingredient 2", mgPerUnit: 800, costPerMg: 0.000075, supplierPaymentDays: 30, moqTiers: [] },
      { id: uid(), name: "Ingredient 3", mgPerUnit: 198, costPerMg: 0.00015, supplierPaymentDays: 30, moqTiers: [] },
    ],
    overhead: [
      { id: uid(), name: "Salaries", cost: 10000 },
      { id: uid(), name: "Rent", cost: 5000 },
      { id: uid(), name: "Insurance", cost: 1000 },
      { id: uid(), name: "Utilities", cost: 500 },
    ],
    monthlyVolumes: [{ skuId: skuId1, qty: 1000 }],
    wDisc: 50,
    dDisc: 25,
    includeShip: true,
    shippingPerPack: 2.5,     // Retail: consumer parcel shipping has a reasonable default
    shippingPerPackW: 0,      // Wholesale: MUST be user-defined (pallets/freight, not parcels)
    shippingPerPackD: 0,      // Distributor: MUST be user-defined (pallets/freight, not parcels)
    shippingRateBrackets: [
      { maxWeightGrams: 100, cost: 3.50 },
      { maxWeightGrams: 250, cost: 4.50 },
      { maxWeightGrams: 500, cost: 5.75 },
      { maxWeightGrams: 1000, cost: 7.50 },
      { maxWeightGrams: 2000, cost: 10.00 },
      { maxWeightGrams: 5000, cost: 15.00 },
    ],
    useShippingRateTable: false,
    ohR: true,
    ohW: true,
    ohD: true,
    includeThirdParty: false,
    includeR: false,   // User must consciously enable each channel
    includeW: false,   // No pre-selected channels — blank slate philosophy
    includeD: false,
    beIncludeOverhead: true,
    retailSalesTaxRate: 0,
    distributorImportDutyRate: 0,
    affiliate: {
      enabled: false,
      tiers: [
        {
          id: uid(),
          name: 'Standard',
          initialType: 'percentage',
          initialRate: 20,
          initialBasis: 'product_only',
          subscriptionEnabled: true,
          subscriptionTiers: [
            { id: uid(), monthStart: 1, monthEnd: 12, rate: 15 },
            { id: uid(), monthStart: 13, monthEnd: 36, rate: 10 },
            { id: uid(), monthStart: 37, monthEnd: 60, rate: 5 },
          ],
          minPayoutThreshold: 50,
        },
      ],
      activeTierId: '', // set at runtime below
      monthlyNewReferrals: 100,
      avgOrderPacks: 2,
      subscriptionConversionRate: 25,
      cookieDays: 60,
      attributionModel: 'first_click',
      clickToPurchaseRate: 5,
      payoutDayOfMonth: 15,
      payoutDelayMonths: 1,
    },
    overrides: [],
    commissions: {
      president: {
        name: "President of Sales",
        type: "pctGrossRev",
        val: 1,
        baseSalary: 0,
        chR: false,
        chW: false,
        chD: false,
      },
      vps: [
        {
          id: uid(),
          name: "VP of Sales",
          type: "pctGrossRev",
          val: 2,
          baseSalary: 0,
          chR: false,
          chW: false,
          chD: false,
          includePres: true,
        },
      ],
      rsms: [
        {
          id: uid(),
          name: "RSM 1",
          type: "pctGrossRev",
          val: 3,
          baseSalary: 0,
          chR: false,
          chW: false,
          chD: false,
          assignedVP: "",
        },
      ],
      sps: [
        {
          id: uid(),
          name: "Salesperson 1",
          type: "pctGrossRev",
          val: 5,
          baseSalary: 0,
          chR: false,
          chW: false,
          chD: false,
          assignedRSM: "",
          assignedVp_R: "",
          assignedVp_W: "",
          assignedVp_D: "",
          bonuses: [],
        },
      ],
    },
    thirdPartyCompanies: defaultThirdPartyCompanies,
    subscriptionPlans: [
      {
        id: uid(),
        name: "Basic Monthly",
        monthlyPrice: 49.99,
        items: [{ skuId: skuId1, skuName: "SKU-A", packsPerMonth: 1 }],
        startingSubscribers: 100,
        monthlyGrowthRate: 5,
        monthlyChurnRate: 3,
        included: false,  // User must consciously enable subscription plans
        cac: 25,
      },
    ],
    customerPaymentTerms: {
      retailDays: 0,      // immediate
      wholesaleDays: 30,  // Net-30
      distributorDays: 60, // Net-60
    },
    inventoryLeadTimeDays: 30,
    startingCashBalance: 50000,
    capitalExpenditures: [],
    debtServiceMonthly: 0,
    campaigns: [],
    auditLog: [],
    marketingEnabled: false,
    marketingEmployees: [],
    marketingExpenses: [],
    shippingEmployeesEnabled: false,
    shippingEmployees: [],
    shippingMaterials: [],
  };
};

// v3: omit unchanged top-level defaults, then JSONCrush + LZ-String.
// v2 (c~) and v1 links remain readable for backward compatibility.
const URL_PREFIX_V2 = "c~";
const URL_PREFIX_V3 = "d~";
export const MAX_SHARE_URL_LENGTH = 30_000;

const omitUnchangedDefaults = (state: CalculatorState): Partial<CalculatorState> => {
  const defaults = createDefaultState();
  const compact: Partial<CalculatorState> = {};

  (Object.keys(state) as (keyof CalculatorState)[]).forEach((key) => {
    if (JSON.stringify(state[key]) !== JSON.stringify(defaults[key])) {
      Object.assign(compact, { [key]: state[key] });
    }
  });
  return compact;
};

export const encodeState = (state: CalculatorState): string => {
  try {
    const compact = omitUnchangedDefaults(state);
    const crushed = JSONCrush.crush(JSON.stringify(compact));
    return URL_PREFIX_V3 + LZString.compressToBase64(crushed);
  } catch {
    return "";
  }
};

export const decodeState = (hash: string): CalculatorState | null => {
  const raw = hash.replace(/^#/, "");
  if (!raw) return null;

  if (raw.startsWith(URL_PREFIX_V3)) {
    try {
      const crushed = LZString.decompressFromBase64(raw.slice(URL_PREFIX_V3.length));
      if (!crushed) return null;
      const compact = JSON.parse(JSONCrush.uncrush(crushed)) as Partial<CalculatorState> | null;
      if (!compact || typeof compact !== "object" || Array.isArray(compact)) return null;
      return { ...createDefaultState(), ...compact };
    } catch {
      return null;
    }
  }

  // v2: LZ-String compressed JSON
  if (raw.startsWith(URL_PREFIX_V2)) {
    try {
      const json = LZString.decompressFromBase64(raw.slice(URL_PREFIX_V2.length));
      if (!json) return null;
      return JSON.parse(json) as CalculatorState;
    } catch {
      return null;
    }
  }

  // v1: Legacy base64+encodeURIComponent (backward compatible)
  try {
    const json = decodeURIComponent(atob(raw));
    return JSON.parse(json) as CalculatorState;
  } catch {
    return null;
  }
};

const CURRENT_SCHEMA_VERSION = 2;

/**
 * Migration runner: takes any decoded/loaded state and ensures it matches
 * the current schema version. Each new schema bump adds a case here.
 */
export const migrateState = (raw: Partial<CalculatorState>): CalculatorState => {
  const defaults = createDefaultState();
  // v0 -> v1: Add schemaVersion, per-SKU packaging, subscriptionPlans,
  //           cashFlow fields, capitalExpenditures, debtServiceMonthly
  const migrated: CalculatorState = {
    ...defaults,
    ...raw,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    skus: (raw.skus ?? defaults.skus).map((sku) => ({
      ...defaults.skus[0],
      ...sku,
      packaging: sku.packaging ?? createDefaultPackaging(),
    })),
    subscriptionPlans: raw.subscriptionPlans ?? defaults.subscriptionPlans,
    customerPaymentTerms: raw.customerPaymentTerms ?? defaults.customerPaymentTerms,
    inventoryLeadTimeDays: raw.inventoryLeadTimeDays ?? defaults.inventoryLeadTimeDays,
    startingCashBalance: raw.startingCashBalance ?? defaults.startingCashBalance,
    capitalExpenditures: raw.capitalExpenditures ?? defaults.capitalExpenditures,
    debtServiceMonthly: raw.debtServiceMonthly ?? defaults.debtServiceMonthly,
    shippingRateBrackets: raw.shippingRateBrackets ?? defaults.shippingRateBrackets,
    useShippingRateTable: raw.useShippingRateTable ?? defaults.useShippingRateTable,
    retailSalesTaxRate: raw.retailSalesTaxRate ?? defaults.retailSalesTaxRate,
    distributorImportDutyRate: raw.distributorImportDutyRate ?? defaults.distributorImportDutyRate,
    campaigns: raw.campaigns ?? defaults.campaigns,
    overrides: raw.overrides ?? defaults.overrides,
    affiliate: raw.affiliate ?? defaults.affiliate,
    ingredients: (raw.ingredients ?? defaults.ingredients).map((ing) => ({
      ...ing,
      moqTiers: ing.moqTiers ?? [],
    })),
    // v2: Commissions are B2B only — force all channel flags false + add baseSalary on old data
    commissions: {
      president: { ...(raw.commissions?.president ?? defaults.commissions.president), baseSalary: raw.commissions?.president?.baseSalary ?? 0, chR: false },
      vps: (raw.commissions?.vps ?? defaults.commissions.vps).map((vp) => ({ ...vp, baseSalary: vp.baseSalary ?? 0, chR: false })),
      rsms: (raw.commissions?.rsms ?? defaults.commissions.rsms).map((rsm) => ({ ...rsm, baseSalary: rsm.baseSalary ?? 0, chR: false })),
      sps: (raw.commissions?.sps ?? defaults.commissions.sps).map((sp) => ({ ...sp, baseSalary: sp.baseSalary ?? 0, chR: false })),
    },
    // v2: Add marketing and shipping (default off/empty for old data)
    marketingEnabled: raw.marketingEnabled ?? false,
    marketingEmployees: raw.marketingEmployees ?? [],
    marketingExpenses: raw.marketingExpenses ?? [],
    shippingEmployeesEnabled: raw.shippingEmployeesEnabled ?? false,
    shippingEmployees: raw.shippingEmployees ?? [],
    shippingMaterials: raw.shippingMaterials ?? [],
    // v2: Per-channel shipping costs (default to same as retail for old data)
    shippingPerPackW: raw.shippingPerPackW ?? raw.shippingPerPack ?? 2.5,
    shippingPerPackD: raw.shippingPerPackD ?? raw.shippingPerPack ?? 2.5,
  };

  return migrated;
};

const LS_KEY = "channel_calc_scenarios_v10";
const MAX_SCENARIOS = 50;

const loadScenarios = (): Scenario[] => {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Migrate each scenario's inputs to current schema
    return parsed.map((s: Scenario) => ({
      ...s,
      inputs: migrateState(s.inputs),
    }));
  } catch {
    return [];
  }
};

const saveScenarios = (list: Scenario[]): string | null => {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(list));
    return null;
  } catch {
    return "Browser storage is full or unavailable; scenario changes were not saved.";
  }
};

export function useCalculator() {
  // Compute initial state (URL hash or default)
  const initialState = useMemo(() => {
    if (typeof window !== "undefined" && window.location.hash) {
      const decoded = decodeState(window.location.hash);
      if (decoded) return migrateState(decoded);
    }
    return createDefaultState();
  }, []);

  const { state, setState, undo, redo, canUndo, canRedo, reset: resetHistory } = useUndoRedo(initialState, { maxHistory: 50 });

  // Recovery: check for auto-saved state on mount
  const [showRecovery, setShowRecovery] = useState(false);
  const [recoveredState, setRecoveredState] = useState<CalculatorState | null>(null);
  const [shareUrlTooLong, setShareUrlTooLong] = useState(false);
  const [persistenceError, setPersistenceError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(AUTOSAVE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as CalculatorState;
      if (parsed.schemaVersion && parsed.schemaVersion >= 1) {
        const migrated = migrateState(parsed);
        const isSame = JSON.stringify(migrated) === JSON.stringify(state);
        if (!isSame) {
          setRecoveredState(migrated);
          setShowRecovery(true);
        }
      }
    } catch {
      // ignore
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const result = calculate(state);

  // Sensitivity / simulation shadow state
  const sensitivity = useSensitivity(state, result);

  useEffect(() => {
    if (!sensitivity.isActive) {
      sensitivity.reset();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, sensitivity.isActive]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (typeof window === "undefined") return;
      const encoded = encodeState(state);
      const nextHash = encoded ? `#${encoded}` : "";
      if (!nextHash || nextHash.length > MAX_SHARE_URL_LENGTH) {
        setShareUrlTooLong(true);
        return;
      }
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, "", nextHash);
      }
      setShareUrlTooLong(false);
    }, 500);
    return () => clearTimeout(timer);
  }, [state]);

  // Ensure affiliate activeTierId is set
  useEffect(() => {
    if (state.affiliate.enabled && state.affiliate.tiers.length > 0 && !state.affiliate.activeTierId) {
      updateState({ affiliate: { ...state.affiliate, activeTierId: state.affiliate.tiers[0].id } });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.affiliate.enabled, state.affiliate.tiers, state.affiliate.activeTierId]);

  // Auto-save every 30 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      try {
        localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(state));
        setPersistenceError(null);
      } catch {
        setPersistenceError("Browser storage is full or unavailable; latest changes were not auto-saved.");
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [state]);

  const updateWithAudit = useCallback((updater: (prev: CalculatorState) => CalculatorState) => {
    setState((prev) => {
      const next = updater(prev);
      const changes = diffState(prev, next);
      return changes.length > 0
        ? { ...next, auditLog: trimAuditLog([...prev.auditLog, ...changes]) }
        : next;
    });
  }, [setState]);

  const updateState = useCallback((patch: Partial<CalculatorState>) => {
    setState((prev) => {
      let next = { ...prev, ...patch };

      // Auto-sync overhead flags with channel include flags
      // If a channel is excluded, it cannot carry overhead
      if (patch.includeR !== undefined && !patch.includeR) next = { ...next, ohR: false };
      if (patch.includeW !== undefined && !patch.includeW) next = { ...next, ohW: false };
      if (patch.includeD !== undefined && !patch.includeD) next = { ...next, ohD: false };
      // If a channel is included, it must carry overhead (product creation costs are real)
      if (patch.includeR !== undefined && patch.includeR) next = { ...next, ohR: true };
      if (patch.includeW !== undefined && patch.includeW) next = { ...next, ohW: true };
      if (patch.includeD !== undefined && patch.includeD) next = { ...next, ohD: true };

      // Diff and append audit log entries for meaningful changes
      const changes = diffState(prev, next);
      if (changes.length > 0) {
        const mergedLog = trimAuditLog([...prev.auditLog, ...changes]);
        return { ...next, auditLog: mergedLog };
      }
      return next;
    });
  }, [setState]);

  // SKU
  const addSKU = useCallback(() => {
    const id = uid();
    setState((prev) => {
      const newSku: SKU = {
        id,
        name: `SKU-${prev.skus.length + 1}`,
        unitsPerPack: 10,
        retailPrice: 199.99,
        mixR: 100,
        mixW: 0,
        mixD: 0,
        packaging: createDefaultPackaging(),
      };
      const entry = createAuditEntry("Product", `Added SKU "${newSku.name}"`, `skus.${prev.skus.length}`, "—", `Units: ${newSku.unitsPerPack}, Price: $${newSku.retailPrice}`);
      return {
        ...prev,
        skus: [...prev.skus, newSku],
        order: [...prev.order, { skuId: id, qty: 0 }],
        monthlyVolumes: [...prev.monthlyVolumes, { skuId: id, qty: 1000 }],
        auditLog: trimAuditLog([...prev.auditLog, entry]),
      };
    });
  }, [setState]);

  const removeSKU = useCallback((id: string) => {
    setState((prev) => {
      const sku = prev.skus.find((s) => s.id === id);
      const entry = createAuditEntry("Product", `Removed SKU "${sku?.name || id}"`, `skus.${prev.skus.findIndex((s) => s.id === id)}`, sku ? `Units: ${sku.unitsPerPack}, Price: $${sku.retailPrice}` : "—", "Removed");
      return {
        ...prev,
        skus: prev.skus.filter((s) => s.id !== id),
        order: prev.order.filter((o) => o.skuId !== id),
        monthlyVolumes: prev.monthlyVolumes.filter((m) => m.skuId !== id),
        auditLog: trimAuditLog([...prev.auditLog, entry]),
      };
    });
  }, [setState]);

  const updateSKU = useCallback((id: string, patch: Partial<SKU>) => {
    updateWithAudit((prev) => ({
      ...prev,
      skus: prev.skus.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  }, [updateWithAudit]);

  const updateOrderQty = useCallback((skuId: string, qty: number) => {
    updateWithAudit((prev) => ({
      ...prev,
      order: prev.order.map((o) =>
        o.skuId === skuId ? { ...o, qty: Math.max(0, qty) } : o
      ),
    }));
  }, [updateWithAudit]);

  // Ingredients
  const addIngredient = useCallback(() => {
    setState((prev) => {
      const idx = prev.ingredients.length;
      const entry = createAuditEntry("Ingredients", `Added Ingredient #${idx + 1}`, `ingredients.${idx}`, "—", "New ingredient added");
      return {
        ...prev,
        ingredients: [
          ...prev.ingredients,
          { id: uid(), name: "", mgPerUnit: 0, costPerMg: 0, supplierPaymentDays: 30, moqTiers: [] },
        ],
        auditLog: trimAuditLog([...prev.auditLog, entry]),
      };
    });
  }, [setState]);

  const setIngredients = useCallback((ingredients: Ingredient[]) => {
    updateWithAudit((prev) => ({
      ...prev,
      ingredients,
    }));
  }, [updateWithAudit]);

  const updateIngredient = useCallback(
    (id: string, patch: Partial<Ingredient>) => {
      updateWithAudit((prev) => ({
        ...prev,
        ingredients: prev.ingredients.map((i) =>
          i.id === id ? { ...i, ...patch } : i
        ),
      }));
    },
    [updateWithAudit]
  );

  const removeIngredient = useCallback((id: string) => {
    setState((prev) => {
      const ing = prev.ingredients.find((i) => i.id === id);
      const entry = createAuditEntry("Ingredients", `Removed Ingredient "${ing?.name || id}"`, `ingredients.${prev.ingredients.findIndex((i) => i.id === id)}`, `${ing?.mgPerUnit}mg @ $${ing?.costPerMg}/mg`, "Removed");
      return {
        ...prev,
        ingredients: prev.ingredients.filter((i) => i.id !== id),
        auditLog: trimAuditLog([...prev.auditLog, entry]),
      };
    });
  }, [setState]);

  // Packaging (per-SKU)
  const addPackagingLayer = useCallback((skuId: string) => {
    setState((prev) => ({
      ...prev,
      skus: prev.skus.map((s) =>
        s.id === skuId
          ? {
              ...s,
              packaging: [
                ...s.packaging,
                { id: uid(), name: "", costPerUnit: 0, unitsPerLayer: 1, weightPerUnit: 0, included: true },
              ],
            }
          : s
      ),
    }));
  }, [setState]);

  const updatePackagingLayer = useCallback(
    (skuId: string, layerId: string, patch: Partial<PackagingLayer>) => {
      updateWithAudit((prev) => ({
        ...prev,
        skus: prev.skus.map((s) =>
          s.id === skuId
            ? {
                ...s,
                packaging: s.packaging.map((p) =>
                  p.id === layerId ? { ...p, ...patch } : p
                ),
              }
            : s
        ),
      }));
    },
    [updateWithAudit]
  );

  const removePackagingLayer = useCallback((skuId: string, layerId: string) => {
    setState((prev) => ({
      ...prev,
      skus: prev.skus.map((s) =>
        s.id === skuId
          ? { ...s, packaging: s.packaging.filter((p) => p.id !== layerId) }
          : s
      ),
    }));
  }, [setState]);

  // Subscriptions
  const addSubscriptionPlan = useCallback(() => {
    setState((prev) => {
      const newName = `Plan ${prev.subscriptionPlans.length + 1}`;
      const entry = createAuditEntry("Subscriptions", `Added "${newName}"`, `subscriptionPlans.${prev.subscriptionPlans.length}`, "—", "$49.99/mo, 100 subs");
      return {
        ...prev,
        subscriptionPlans: [
          ...prev.subscriptionPlans,
          {
            id: uid(),
            name: newName,
            monthlyPrice: 49.99,
            items: prev.skus.length > 0
              ? [{ skuId: prev.skus[0].id, skuName: prev.skus[0].name, packsPerMonth: 1 }]
              : [],
            startingSubscribers: 100,
            monthlyGrowthRate: 5,
            monthlyChurnRate: 3,
            included: true,
            cac: 25,
          },
        ],
        auditLog: trimAuditLog([...prev.auditLog, entry]),
      };
    });
  }, [setState]);

  const updateSubscriptionPlan = useCallback(
    (id: string, patch: Partial<import("@/types/calculator").SubscriptionPlan>) => {
      updateWithAudit((prev) => ({
        ...prev,
        subscriptionPlans: prev.subscriptionPlans.map((p) =>
          p.id === id ? { ...p, ...patch } : p
        ),
      }));
    },
    [updateWithAudit]
  );

  const removeSubscriptionPlan = useCallback((id: string) => {
    setState((prev) => {
      const plan = prev.subscriptionPlans.find((p) => p.id === id);
      const entry = createAuditEntry("Subscriptions", `Removed "${plan?.name || id}"`, `subscriptionPlans.${prev.subscriptionPlans.findIndex((p) => p.id === id)}`, `$${plan?.monthlyPrice}/mo, ${plan?.startingSubscribers} subs`, "Removed");
      return {
        ...prev,
        subscriptionPlans: prev.subscriptionPlans.filter((p) => p.id !== id),
        auditLog: trimAuditLog([...prev.auditLog, entry]),
      };
    });
  }, [setState]);

  const addSubscriptionItem = useCallback((planId: string, skuId: string, skuName: string) => {
    setState((prev) => ({
      ...prev,
      subscriptionPlans: prev.subscriptionPlans.map((p) =>
        p.id === planId
          ? {
              ...p,
              items: [...p.items, { skuId, skuName, packsPerMonth: 1 }],
            }
          : p
      ),
    }));
  }, [setState]);

  const updateSubscriptionItem = useCallback(
    (planId: string, skuId: string, patch: { packsPerMonth?: number }) => {
      updateWithAudit((prev) => ({
        ...prev,
        subscriptionPlans: prev.subscriptionPlans.map((p) =>
          p.id === planId
            ? {
                ...p,
                items: p.items.map((i) =>
                  i.skuId === skuId ? { ...i, ...patch } : i
                ),
              }
            : p
        ),
      }));
    },
    [updateWithAudit]
  );

  const removeSubscriptionItem = useCallback((planId: string, skuId: string) => {
    setState((prev) => ({
      ...prev,
      subscriptionPlans: prev.subscriptionPlans.map((p) =>
        p.id === planId
          ? { ...p, items: p.items.filter((i) => i.skuId !== skuId) }
          : p
      ),
    }));
  }, [setState]);

  // Overhead
  const addOverhead = useCallback(() => {
    setState((prev) => {
      const entry = createAuditEntry("Overhead", `Added Overhead Item #${prev.overhead.length + 1}`, `overhead.${prev.overhead.length}`, "—", "New overhead line");
      return {
        ...prev,
        overhead: [...prev.overhead, { id: uid(), name: "", cost: 0 }],
        auditLog: trimAuditLog([...prev.auditLog, entry]),
      };
    });
  }, [setState]);

  const updateOverhead = useCallback(
    (id: string, patch: Partial<OverheadItem>) => {
      updateWithAudit((prev) => ({
        ...prev,
        overhead: prev.overhead.map((o) =>
          o.id === id ? { ...o, ...patch } : o
        ),
      }));
    },
    [updateWithAudit]
  );

  const removeOverhead = useCallback((id: string) => {
    setState((prev) => {
      const oh = prev.overhead.find((o) => o.id === id);
      const entry = createAuditEntry("Overhead", `Removed "${oh?.name || id}"`, `overhead.${prev.overhead.findIndex((o) => o.id === id)}`, `${oh?.name}: $${oh?.cost}/mo`, "Removed");
      return {
        ...prev,
        overhead: prev.overhead.filter((o) => o.id !== id),
        auditLog: trimAuditLog([...prev.auditLog, entry]),
      };
    });
  }, [setState]);

  // Marketing
  const addMarketingEmployee = useCallback(() => {
    setState((prev) => {
      const newName = `Marketing ${prev.marketingEmployees.length + 1}`;
      const entry = createAuditEntry("System", `Added Marketing Employee "${newName}"`, `marketingEmployees.${prev.marketingEmployees.length}`, "—", "New marketing employee");
      return {
        ...prev,
        marketingEmployees: [...prev.marketingEmployees, { id: uid(), name: newName, title: "", isHourly: false, salary: 0, hourlyRate: 0, hoursPerWeek: 40 }],
        auditLog: trimAuditLog([...prev.auditLog, entry]),
      };
    });
  }, [setState]);

  const removeMarketingEmployee = useCallback((id: string) => {
    setState((prev) => {
      const emp = prev.marketingEmployees.find((e) => e.id === id);
      const entry = createAuditEntry("System", `Removed Marketing "${emp?.name || id}"`, `marketingEmployees.${prev.marketingEmployees.findIndex((e) => e.id === id)}`, `$${emp?.salary}/mo — ${emp?.title}`, "Removed");
      return {
        ...prev,
        marketingEmployees: prev.marketingEmployees.filter((e) => e.id !== id),
        auditLog: trimAuditLog([...prev.auditLog, entry]),
      };
    });
  }, [setState]);

  const updateMarketingEmployee = useCallback((id: string, patch: Partial<MarketingEmployee>) => {
    updateWithAudit((prev) => ({
      ...prev,
      marketingEmployees: prev.marketingEmployees.map((e) => e.id === id ? { ...e, ...patch } : e),
    }));
  }, [updateWithAudit]);

  const addMarketingExpense = useCallback(() => {
    setState((prev) => {
      const entry = createAuditEntry("System", `Added Marketing Expense`, `marketingExpenses.${prev.marketingExpenses.length}`, "—", "New expense");
      return {
        ...prev,
        marketingExpenses: [...prev.marketingExpenses, { id: uid(), category: "Custom" as const, name: "", amount: 0, channels: { retail: true, wholesale: true, distributor: true } }],
        auditLog: trimAuditLog([...prev.auditLog, entry]),
      };
    });
  }, [setState]);

  const removeMarketingExpense = useCallback((id: string) => {
    setState((prev) => {
      const exp = prev.marketingExpenses.find((e) => e.id === id);
      const entry = createAuditEntry("System", `Removed Marketing Expense "${exp?.name || id}"`, `marketingExpenses.${prev.marketingExpenses.findIndex((e) => e.id === id)}`, `${exp?.category}: $${exp?.amount}/mo`, "Removed");
      return {
        ...prev,
        marketingExpenses: prev.marketingExpenses.filter((e) => e.id !== id),
        auditLog: trimAuditLog([...prev.auditLog, entry]),
      };
    });
  }, [setState]);

  const updateMarketingExpense = useCallback((id: string, patch: Partial<MarketingExpense>) => {
    updateWithAudit((prev) => ({
      ...prev,
      marketingExpenses: prev.marketingExpenses.map((e) => e.id === id ? { ...e, ...patch } : e),
    }));
  }, [updateWithAudit]);

  // Shipping Employees
  const addShippingEmployee = useCallback(() => {
    setState((prev) => {
      const newName = `Shipping ${prev.shippingEmployees.length + 1}`;
      const entry = createAuditEntry("System", `Added Shipping Employee "${newName}"`, `shippingEmployees.${prev.shippingEmployees.length}`, "—", "New shipping employee");
      return {
        ...prev,
        shippingEmployees: [...prev.shippingEmployees, { id: uid(), name: newName, title: "", isHourly: false, salary: 0, hourlyRate: 0, hoursPerWeek: 40, perItemBonus: 0, perItemBonusEnabled: false }],
        auditLog: trimAuditLog([...prev.auditLog, entry]),
      };
    });
  }, [setState]);

  const removeShippingEmployee = useCallback((id: string) => {
    setState((prev) => {
      const emp = prev.shippingEmployees.find((e) => e.id === id);
      const entry = createAuditEntry("System", `Removed Shipping "${emp?.name || id}"`, `shippingEmployees.${prev.shippingEmployees.findIndex((e) => e.id === id)}`, `$${emp?.salary}/mo — ${emp?.title}`, "Removed");
      return {
        ...prev,
        shippingEmployees: prev.shippingEmployees.filter((e) => e.id !== id),
        auditLog: trimAuditLog([...prev.auditLog, entry]),
      };
    });
  }, [setState]);

  const updateShippingEmployee = useCallback((id: string, patch: Partial<ShippingEmployee>) => {
    updateWithAudit((prev) => ({
      ...prev,
      shippingEmployees: prev.shippingEmployees.map((e) => e.id === id ? { ...e, ...patch } : e),
    }));
  }, [updateWithAudit]);

  // Shipping Materials
  const addShippingMaterial = useCallback(() => {
    setState((prev) => {
      const entry = createAuditEntry("System", `Added Shipping Material`, `shippingMaterials.${prev.shippingMaterials.length}`, "—", "New material");
      return {
        ...prev,
        shippingMaterials: [...prev.shippingMaterials, { id: uid(), name: "", costPerPack: 0 }],
        auditLog: trimAuditLog([...prev.auditLog, entry]),
      };
    });
  }, [setState]);

  const removeShippingMaterial = useCallback((id: string) => {
    setState((prev) => {
      const mat = prev.shippingMaterials.find((m) => m.id === id);
      const entry = createAuditEntry("System", `Removed "${mat?.name || id}"`, `shippingMaterials.${prev.shippingMaterials.findIndex((m) => m.id === id)}`, `$${mat?.costPerPack}/pack`, "Removed");
      return {
        ...prev,
        shippingMaterials: prev.shippingMaterials.filter((m) => m.id !== id),
        auditLog: trimAuditLog([...prev.auditLog, entry]),
      };
    });
  }, [setState]);

  const updateShippingMaterial = useCallback((id: string, patch: Partial<ShippingMaterial>) => {
    updateWithAudit((prev) => ({
      ...prev,
      shippingMaterials: prev.shippingMaterials.map((m) => m.id === id ? { ...m, ...patch } : m),
    }));
  }, [updateWithAudit]);

  const updateMonthlyVolume = useCallback(
    (skuId: string, qty: number) => {
      updateWithAudit((prev) => ({
        ...prev,
        monthlyVolumes: prev.monthlyVolumes.map((m) =>
          m.skuId === skuId ? { ...m, qty: Math.max(0, qty) } : m
        ),
      }));
    },
    [updateWithAudit]
  );

  // Commissions
  const addVP = useCallback(() => {
    setState((prev) => {
      const newName = `VP ${prev.commissions.vps.length + 1}`;
      const entry = createAuditEntry("Commissions", `Added VP "${newName}"`, `commissions.vps.${prev.commissions.vps.length}`, "—", "2% Gross Rev");
      return {
        ...prev,
        commissions: {
          ...prev.commissions,
          vps: [
            ...prev.commissions.vps,
            {
              id: uid(),
              name: newName,
              type: "pctGrossRev",
              val: 2,
              baseSalary: 0,
              chR: false,
              chW: false,
              chD: false,
              includePres: true,
            },
          ],
        },
        auditLog: trimAuditLog([...prev.auditLog, entry]),
      };
    });
  }, [setState]);

  const removeVP = useCallback((id: string) => {
    setState((prev) => {
      const vp = prev.commissions.vps.find((v) => v.id === id);
      const entry = createAuditEntry("Commissions", `Removed VP "${vp?.name || id}"`, `commissions.vps.${prev.commissions.vps.findIndex((v) => v.id === id)}`, `${vp?.val}% Gross Rev`, "Removed");
      return {
        ...prev,
        commissions: {
          ...prev.commissions,
          vps: prev.commissions.vps.filter((v) => v.id !== id),
          rsms: prev.commissions.rsms.map((r) =>
            r.assignedVP === id ? { ...r, assignedVP: "" } : r
          ),
        },
        auditLog: trimAuditLog([...prev.auditLog, entry]),
      };
    });
  }, [setState]);

  const updateVP = useCallback(
    (id: string, patch: Partial<CommissionState["vps"][0]>) => {
      const safePatch = { ...patch };
      delete safePatch.chR;
      updateWithAudit((prev) => ({
        ...prev,
        commissions: {
          ...prev.commissions,
          vps: prev.commissions.vps.map((v) =>
            v.id === id ? { ...v, ...safePatch, chR: false } : v
          ),
        },
      }));
    },
    [updateWithAudit]
  );

  const addRSM = useCallback(() => {
    setState((prev) => {
      const newName = `RSM ${prev.commissions.rsms.length + 1}`;
      const entry = createAuditEntry("Commissions", `Added RSM "${newName}"`, `commissions.rsms.${prev.commissions.rsms.length}`, "—", "3% Gross Rev");
      return {
        ...prev,
        commissions: {
          ...prev.commissions,
          rsms: [
            ...prev.commissions.rsms,
            {
              id: uid(),
              name: newName,
              type: "pctGrossRev",
              val: 3,
              baseSalary: 0,
              chR: false,
              chW: false,
              chD: false,
              assignedVP: "",
            },
          ],
        },
        auditLog: trimAuditLog([...prev.auditLog, entry]),
      };
    });
  }, [setState]);

  const removeRSM = useCallback((id: string) => {
    setState((prev) => {
      const rsm = prev.commissions.rsms.find((r) => r.id === id);
      const entry = createAuditEntry("Commissions", `Removed RSM "${rsm?.name || id}"`, `commissions.rsms.${prev.commissions.rsms.findIndex((r) => r.id === id)}`, `${rsm?.val}% Gross Rev`, "Removed");
      return {
        ...prev,
        commissions: {
          ...prev.commissions,
          rsms: prev.commissions.rsms.filter((r) => r.id !== id),
          sps: prev.commissions.sps.map((s) =>
            s.assignedRSM === id ? { ...s, assignedRSM: "" } : s
          ),
        },
        auditLog: trimAuditLog([...prev.auditLog, entry]),
      };
    });
  }, [setState]);

  const updateRSM = useCallback(
    (id: string, patch: Partial<CommissionState["rsms"][0]>) => {
      const safePatch = { ...patch };
      delete safePatch.chR;
      updateWithAudit((prev) => ({
        ...prev,
        commissions: {
          ...prev.commissions,
          rsms: prev.commissions.rsms.map((r) =>
            r.id === id ? { ...r, ...safePatch, chR: false } : r
          ),
        },
      }));
    },
    [updateWithAudit]
  );

  const addSP = useCallback(() => {
    setState((prev) => {
      const newName = `Rep ${prev.commissions.sps.length + 1}`;
      const entry = createAuditEntry("Commissions", `Added Salesperson "${newName}"`, `commissions.sps.${prev.commissions.sps.length}`, "—", "5% Gross Rev");
      return {
        ...prev,
        commissions: {
          ...prev.commissions,
          sps: [
            ...prev.commissions.sps,
            {
              id: uid(),
              name: newName,
              type: "pctGrossRev",
              val: 5,
              baseSalary: 0,
              chR: false,
              chW: false,
              chD: false,
              assignedRSM: "",
              assignedVp_R: "",
              assignedVp_W: "",
              assignedVp_D: "",
              bonuses: [],
            },
          ],
        },
        auditLog: trimAuditLog([...prev.auditLog, entry]),
      };
    });
  }, [setState]);

  const removeSP = useCallback((id: string) => {
    setState((prev) => {
      const sp = prev.commissions.sps.find((s) => s.id === id);
      const entry = createAuditEntry("Commissions", `Removed Salesperson "${sp?.name || id}"`, `commissions.sps.${prev.commissions.sps.findIndex((s) => s.id === id)}`, `${sp?.val}% Gross Rev`, "Removed");
      return {
        ...prev,
        commissions: {
          ...prev.commissions,
          sps: prev.commissions.sps.filter((s) => s.id !== id),
        },
        auditLog: trimAuditLog([...prev.auditLog, entry]),
      };
    });
  }, [setState]);

  const updateSP = useCallback(
    (id: string, patch: Partial<CommissionState["sps"][0]>) => {
      const safePatch = { ...patch };
      delete safePatch.chR;
      updateWithAudit((prev) => ({
        ...prev,
        commissions: {
          ...prev.commissions,
          sps: prev.commissions.sps.map((s) =>
            s.id === id ? { ...s, ...safePatch, chR: false } : s
          ),
        },
      }));
    },
    [updateWithAudit]
  );

  const addBonus = useCallback((spId: string) => {
    setState((prev) => ({
      ...prev,
      commissions: {
        ...prev.commissions,
        sps: prev.commissions.sps.map((s) =>
          s.id === spId
            ? {
                ...s,
                bonuses: [
                  ...s.bonuses,
                  { id: uid(), metric: "units", thresh: 0, amt: 0 },
                ],
              }
            : s
        ),
      },
    }));
  }, [setState]);

  const updateBonus = useCallback(
    (spId: string, bonusId: string, patch: { metric?: string; thresh?: number; amt?: number }) => {
      updateWithAudit((prev) => ({
        ...prev,
        commissions: {
          ...prev.commissions,
          sps: prev.commissions.sps.map((s) =>
            s.id === spId
              ? {
                  ...s,
                  bonuses: s.bonuses.map((b) =>
                    b.id === bonusId
                      ? {
                          ...b,
                          ...(patch.metric && { metric: patch.metric as "units" | "grossRev" | "grossProfit" }),
                          ...(patch.thresh !== undefined && { thresh: patch.thresh }),
                          ...(patch.amt !== undefined && { amt: patch.amt }),
                        }
                      : b
                  ),
                }
              : s
          ),
        },
      }));
    },
    [updateWithAudit]
  );

  const removeBonus = useCallback((spId: string, bonusId: string) => {
    setState((prev) => ({
      ...prev,
      commissions: {
        ...prev.commissions,
        sps: prev.commissions.sps.map((s) =>
          s.id === spId
            ? { ...s, bonuses: s.bonuses.filter((b) => b.id !== bonusId) }
            : s
        ),
      },
    }));
  }, [setState]);

  const updatePresident = useCallback(
    (patch: Partial<CommissionState["president"]>) => {
      const safePatch = { ...patch };
      delete safePatch.chR;
      updateWithAudit((prev) => ({
        ...prev,
        commissions: {
          ...prev.commissions,
          president: { ...prev.commissions.president, ...safePatch, chR: false },
        },
      }));
    },
    [updateWithAudit]
  );

  // Third Party
  const updateThirdParty = useCallback(
    (companyName: string, patch: Partial<ThirdPartyCompany>) => {
      updateWithAudit((prev) => ({
        ...prev,
        thirdPartyCompanies: prev.thirdPartyCompanies.map((c) =>
          c.name === companyName ? { ...c, ...patch } : c
        ),
      }));
    },
    [updateWithAudit]
  );

  const updateThirdPartyItem = useCallback(
    (companyName: string, itemName: string, cost: number) => {
      updateWithAudit((prev) => ({
        ...prev,
        thirdPartyCompanies: prev.thirdPartyCompanies.map((c) =>
          c.name === companyName
            ? {
                ...c,
                items: c.items.map((i) =>
                  i.name === itemName ? { ...i, cost } : i
                ),
              }
            : c
        ),
      }));
    },
    [updateWithAudit]
  );

  // Overrides
  const addOverride = useCallback(() => {
    setState((prev) => {
      const newName = `Override ${prev.overrides.length + 1}`;
      const entry = createAuditEntry("Overrides", `Added "${newName}"`, `overrides.${prev.overrides.length}`, "—", "1% gross — Retail");
      return {
        ...prev,
        overrides: [
          ...prev.overrides,
          {
            id: uid(),
            name: newName,
            percentage: 1,
            channels: { retail: true, wholesale: false, distributor: false, affiliate: false },
            basis: 'gross' as const,
            enabled: true,
          },
        ],
        auditLog: trimAuditLog([...prev.auditLog, entry]),
      };
    });
  }, [setState]);

  const removeOverride = useCallback((id: string) => {
    setState((prev) => {
      const ov = prev.overrides.find((o) => o.id === id);
      const entry = createAuditEntry("Overrides", `Removed "${ov?.name || id}"`, `overrides.${prev.overrides.findIndex((o) => o.id === id)}`, `${ov?.percentage}% ${ov?.basis} — ${Object.entries(ov?.channels || {}).filter(([, v]) => v).map(([k]) => k).join(", ")}`, "Removed");
      return {
        ...prev,
        overrides: prev.overrides.filter((o) => o.id !== id),
        auditLog: trimAuditLog([...prev.auditLog, entry]),
      };
    });
  }, [setState]);

  const updateOverride = useCallback((id: string, patch: Partial<OverrideEntry>) => {
    updateWithAudit((prev) => ({
      ...prev,
      overrides: prev.overrides.map((o) =>
        o.id === id ? { ...o, ...patch } : o
      ),
    }));
  }, [updateWithAudit]);

  // Scenarios
  const [scenarios, setScenarios] = useState<Scenario[]>(loadScenarios);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving'>('idle');
  const lastSavedSnapshotRef = useRef<string | null>(null);

  const saveScenario = useCallback(
    (label: string, note: string = ""): { success: boolean; message?: string } => {
      if (saveStatus === 'saving') {
        return { success: false, message: "Save already in progress." };
      }

      const trimmedLabel = label.trim();
      const finalLabel = trimmedLabel || `Scenario ${new Date().toLocaleString()}`;
      const finalNote = note.trim();
      const snapshot = JSON.stringify(state);

      // Reject exact duplicate rapid submissions
      if (lastSavedSnapshotRef.current === snapshot) {
        return { success: false, message: "This exact scenario was just saved." };
      }

      // Block at cap — never silently evict
      if (scenarios.length >= MAX_SCENARIOS) {
        return {
          success: false,
          message: `Scenario limit reached (${MAX_SCENARIOS}). Export or delete scenarios before saving new ones.`,
        };
      }

      setSaveStatus('saving');

      const scenario: Scenario = {
        id: uid(),
        savedAt: new Date().toLocaleString(),
        label: finalLabel,
        note: finalNote,
        inputs: JSON.parse(snapshot),
      };

      const next = [scenario, ...scenarios];
      const error = saveScenarios(next);
      setPersistenceError(error);

      if (error) {
        setSaveStatus('idle');
        return { success: false, message: error };
      }

      setScenarios(next);
      lastSavedSnapshotRef.current = snapshot;
      setSaveStatus('idle');

      // Clear duplicate guard after a short cooldown
      setTimeout(() => {
        lastSavedSnapshotRef.current = null;
      }, 3000);

      return { success: true };
    },
    [state, scenarios, saveStatus]
  );

  const loadScenario = useCallback((scenario: Scenario) => {
    setState(migrateState(scenario.inputs));
  }, [setState]);

  const deleteScenario = useCallback(
    (id: string) => {
      const next = scenarios.filter((s) => s.id !== id);
      const error = saveScenarios(next);
      setPersistenceError(error);
      if (!error) setScenarios(next);
    },
    [scenarios]
  );

  const clearScenarios = useCallback(() => {
    const error = saveScenarios([]);
    setPersistenceError(error);
    if (!error) setScenarios([]);
  }, []);

  const toggleUnitSystem = useCallback(() => {
    setState((prev) => ({
      ...prev,
      unitSystem: prev.unitSystem === 'mg' ? 'oz' : 'mg',
    }));
  }, [setState]);

  const resetAll = useCallback(() => {
    resetHistory(createDefaultState());
  }, [resetHistory]);

  const recoverState = useCallback(() => {
    if (recoveredState) {
      resetHistory(recoveredState);
      setShowRecovery(false);
      setRecoveredState(null);
    }
  }, [recoveredState, resetHistory]);

  const dismissRecovery = useCallback(() => {
    setShowRecovery(false);
    setRecoveredState(null);
  }, []);

  return {
    state,
    result,
    shareUrlTooLong,
    persistenceError,
    unitSystem: state.unitSystem,
    toggleUnitSystem,
    updateState,
    addSKU,
    removeSKU,
    updateSKU,
    updateOrderQty,
    addIngredient,
    setIngredients,
    updateIngredient,
    removeIngredient,
    addPackagingLayer,
    updatePackagingLayer,
    removePackagingLayer,
    addOverhead,
    updateOverhead,
    removeOverhead,
    updateMonthlyVolume,
    commissions: state.commissions,
    addVP,
    removeVP,
    updateVP,
    addRSM,
    removeRSM,
    updateRSM,
    addSP,
    removeSP,
    updateSP,
    addBonus,
    updateBonus,
    removeBonus,
    updatePresident,
    thirdPartyCompanies: state.thirdPartyCompanies,
    updateThirdParty,
    updateThirdPartyItem,
    overrides: state.overrides,
    addOverride,
    removeOverride,
    updateOverride,
    scenarios,
    saveStatus,
    saveScenario,
    loadScenario,
    deleteScenario,
    clearScenarios,
    resetAll,
    undo,
    redo,
    canUndo,
    canRedo,
    showRecovery,
    recoverState,
    dismissRecovery,
    subscriptionPlans: state.subscriptionPlans,
    addSubscriptionPlan,
    updateSubscriptionPlan,
    removeSubscriptionPlan,
    addSubscriptionItem,
    updateSubscriptionItem,
    removeSubscriptionItem,
    sensitivity,
    // Marketing
    marketingEnabled: state.marketingEnabled,
    marketingEmployees: state.marketingEmployees,
    marketingExpenses: state.marketingExpenses,
    addMarketingEmployee,
    removeMarketingEmployee,
    updateMarketingEmployee,
    addMarketingExpense,
    removeMarketingExpense,
    updateMarketingExpense,
    // Shipping Employees
    shippingEmployeesEnabled: state.shippingEmployeesEnabled,
    shippingEmployees: state.shippingEmployees,
    addShippingEmployee,
    removeShippingEmployee,
    updateShippingEmployee,
    shippingMaterials: state.shippingMaterials,
    addShippingMaterial,
    removeShippingMaterial,
    updateShippingMaterial,
  };
}
