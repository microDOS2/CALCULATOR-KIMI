import { describe, it, expect } from 'vitest'
import { calculate, getSkuMonthlyVolume, money3 } from '../calculator'
import type { CalculatorState, SKU, Ingredient, SubscriptionPlan, ShippingEmployee, MarketingEmployee } from '@/types/calculator'

const baseSku: SKU = {
  id: 'sku1',
  name: 'Test SKU',
  unitsPerPack: 10,
  retailPrice: 100,
  mixR: 50,
  mixW: 30,
  mixD: 20,
  packaging: [
    { id: 'p1', name: 'Box', costPerUnit: 1, unitsPerLayer: 1, weightPerUnit: 10, included: true },
  ],
}

const baseIng: Ingredient = {
  id: 'ing1',
  name: 'Test Ing',
  mgPerUnit: 100,
  costPerMg: 0.01,
  supplierPaymentDays: 30,
  moqTiers: [],
}

const makeState = (overrides: Partial<CalculatorState> = {}): CalculatorState => ({
  schemaVersion: 1,
  unitSystem: 'mg',
  skus: [baseSku],
  order: [{ skuId: 'sku1', qty: 100 }],
  ingredients: [baseIng],
  overhead: [{ id: 'oh1', name: 'Rent', cost: 3000 }],
  monthlyVolumes: [{ skuId: 'sku1', qty: 1000 }],
  wDisc: 20,
  dDisc: 10,
  includeShip: true,
  shippingPerPack: 5,
  shippingPerPackW: 3,
  shippingPerPackD: 2,
  shippingRateBrackets: [],
  useShippingRateTable: false,
  ohR: true,
  ohW: true,
  ohD: true,
  includeThirdParty: false,
  includeR: true,
  includeW: true,
  includeD: true,
  beIncludeOverhead: true,
  retailSalesTaxRate: 0,
  distributorImportDutyRate: 0,
  affiliate: {
    enabled: false,
    tiers: [],
    activeTierId: '',
    monthlyNewReferrals: 0,
    avgOrderPacks: 1,
    subscriptionConversionRate: 0,
    cookieDays: 30,
    attributionModel: 'last_click',
    clickToPurchaseRate: 0,
    payoutDayOfMonth: 1,
    payoutDelayMonths: 0,
  },
  overrides: [],
  commissions: {
    president: { name: 'Pres', type: 'pctGrossRev', val: 0, baseSalary: 0, chR: false, chW: false, chD: false },
    vps: [],
    rsms: [],
    sps: [],
  },
  thirdPartyCompanies: [],
  subscriptionPlans: [],
  customerPaymentTerms: { retailDays: 0, wholesaleDays: 30, distributorDays: 60 },
  inventoryLeadTimeDays: 15,
  startingCashBalance: 10000,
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
  ...overrides,
})

// ── Raw-input helpers for independent expectations ──
// Per-pack ingredient cost = 100 mg * $0.01/mg * 10 units = $10
// Per-pack packaging cost = $1 * (10/1) = $10
// COGS per pack = $20
const RAW_COGS_PER_PACK = 100 * 0.01 * 10 + 1 * 10 // 20
const RAW_GP_R = 100 - RAW_COGS_PER_PACK // 80
const RAW_GP_W = 100 * 0.8 - RAW_COGS_PER_PACK // 60
const RAW_GP_D = 100 * 0.8 * 0.9 - RAW_COGS_PER_PACK // 52

describe('money3 formatting', () => {
  it('formats negative values with one leading minus sign', () => {
    expect(money3(-16.5)).toBe('-$16.5')
    expect(money3(-3312.35)).toBe('-$3,312.35')
    expect(money3(12.345)).toBe('$12.345')
    expect(money3(0)).toBe('$0')
  })
})

describe('Fix 1: overhead per pack uses total monthly volume', () => {
  it('uses monthly volume not order packs for overhead allocation', () => {
    // order qty = 100, monthly volume = 1000
    // overhead = 3000
    // old: 3000 / 100 = 30; new: 3000 / 1000 = 3
    const state = makeState()
    const r = calculate(state)
    expect(r.ohPerPack).toBeCloseTo(3, 4)
  })

  it('preserves per-channel enabled/disabled handling', () => {
    const state = makeState({ ohR: true, ohW: false, ohD: false, includeW: true, includeD: true })
    const r = calculate(state)
    // monthly packs: R=500, W=300, D=200; only R enabled for overhead
    // ohPerPack = 3000 / 500 = 6
    expect(r.ohPerPack).toBeCloseTo(6, 4)
    expect(r.ohPerPackR).toBeCloseTo(6, 4)
    expect(r.ohPerPackW).toBe(0)
    expect(r.ohPerPackD).toBe(0)
  })

  it('zero overhead when no channels enabled', () => {
    const state = makeState({ ohR: false, ohW: false, ohD: false })
    const r = calculate(state)
    expect(r.ohPerPack).toBe(0)
    expect(r.ohPerPackR).toBe(0)
    expect(r.ohPerPackW).toBe(0)
    expect(r.ohPerPackD).toBe(0)
  })
})

describe('Fix 2: blended operating profit and break-even include weighted shipping', () => {
  it('blended op profit subtracts weighted shipping', () => {
    const state = makeState({ includeR: true, includeW: true, includeD: true })
    const r = calculate(state)
    // Independent calculation from raw inputs:
    // monthly packs: R=500, W=300, D=200
    // bgpp = (500*80 + 300*60 + 200*52) / 1000 = 68.4
    // shipBlended = (500*5 + 300*3 + 200*2) / 1000 = 3.8
    // ohPerPack = 3000 / 1000 = 3
    // bopp = 68.4 - 3 - 3.8 = 61.6
    expect(r.bopp).toBeCloseTo(61.6, 4)
  })

  it('blended break-even contribution includes shipping deduction', () => {
    const state = makeState()
    const r = calculate(state)
    // contribB = bgpp - shipBlended = 68.4 - 3.8 = 64.6
    // beUnitsB = ohTotal / contribB = 3000 / 64.6
    const expectedBeUnitsB = 3000 / 64.6
    expect(r.beUnitsB).toBeCloseTo(expectedBeUnitsB, 4)
  })
})

describe('Fix 3: cash-flow revenue collection honors channel-specific payment terms', () => {
  it('retail immediate, wholesale 30d, distributor 60d', () => {
    const state = makeState({
      customerPaymentTerms: { retailDays: 0, wholesaleDays: 30, distributorDays: 60 },
      monthlyVolumes: [{ skuId: 'sku1', qty: 1000 }],
    })
    const r = calculate(state)
    // monthlyRevR = 500*100 = 50000
    // monthlyRevW = 300*80 = 24000
    // monthlyRevD = 200*72 = 14400
    // Month 1: retail collected (0 delay), wholesale not yet (30d=1m delay), distributor not yet (60d=2m delay)
    expect(r.cashFlow.months[0].revenueCollected).toBeCloseTo(50000, 0)
    // Month 2: retail + wholesale
    expect(r.cashFlow.months[1].revenueCollected).toBeCloseTo(50000 + 24000, 0)
    // Month 3: all channels
    expect(r.cashFlow.months[2].revenueCollected).toBeCloseTo(50000 + 24000 + 14400, 0)
  })

  it('no arbitrary 20% partial collection in month 1 with delays', () => {
    const state = makeState({
      customerPaymentTerms: { retailDays: 30, wholesaleDays: 30, distributorDays: 30 },
    })
    const r = calculate(state)
    // All channels have 30-day delay = 1 month, so month 1 collects nothing
    expect(r.cashFlow.months[0].revenueCollected).toBe(0)
    expect(r.cashFlow.months[1].revenueCollected).toBeGreaterThan(0)
  })
})

describe('Fix 4: hourly marketing and shipping payroll uses hourlyRate*hoursPerWeek*52/12', () => {
  it('marketing hourly employee uses hourly formula', () => {
    const emp: MarketingEmployee = {
      id: 'm1', name: 'Mark', title: 'Marketer', isHourly: true, salary: 3000, hourlyRate: 25, hoursPerWeek: 40,
    }
    const state = makeState({ marketingEnabled: true, marketingEmployees: [emp] })
    const r = calculate(state)
    const expected = 25 * 40 * 52 / 12
    expect(r.cashFlow.months[0].marketingSalaryTotal).toBeCloseTo(expected, 4)
  })

  it('marketing salaried employee uses salary', () => {
    const emp: MarketingEmployee = {
      id: 'm1', name: 'Mark', title: 'Marketer', isHourly: false, salary: 5000, hourlyRate: 0, hoursPerWeek: 0,
    }
    const state = makeState({ marketingEnabled: true, marketingEmployees: [emp] })
    const r = calculate(state)
    expect(r.cashFlow.months[0].marketingSalaryTotal).toBe(5000)
  })

  it('shipping hourly employee uses hourly formula', () => {
    const emp: ShippingEmployee = {
      id: 's1', name: 'Ship', title: 'Shipper', isHourly: true, salary: 2000, hourlyRate: 20, hoursPerWeek: 40,
      perItemBonus: 0, perItemBonusEnabled: false,
    }
    const state = makeState({ shippingEmployeesEnabled: true, shippingEmployees: [emp] })
    const r = calculate(state)
    const expected = 20 * 40 * 52 / 12
    expect(r.cashFlow.months[0].shippingSalaryTotal).toBeCloseTo(expected, 4)
  })
})

describe('Fix 5: commission cash outflow includes all commission and bonus outflows', () => {
  it('commissionsPaid equals totalComm not just base salary', () => {
    const state = makeState({
      commissions: {
        president: { name: 'Pres', type: 'pctGrossRev', val: 1, baseSalary: 1000, chR: false, chW: true, chD: true },
        vps: [],
        rsms: [],
        sps: [
          {
            id: 'sp1', name: 'Alice', type: 'pctGrossRev', val: 5, baseSalary: 2000,
            chR: false, chW: true, chD: false, assignedRSM: '', assignedVp_R: '', assignedVp_W: '', assignedVp_D: '',
            bonuses: [],
          },
        ],
      },
    })
    const r = calculate(state)
    // totalComm should include president override + sp base + sp override
    expect(r.commissionResults.totalComm).toBeGreaterThan(r.commissionResults.totalBaseSalary)
    expect(r.cashFlow.months[0].commissionsPaid).toBe(r.commissionResults.totalComm)
  })
})

describe('Fix 6: multi-plan subscription cash flow tracks each plan independently', () => {
  it('two plans with different prices/growth/churn produce correct combined revenue', () => {
    const plans: SubscriptionPlan[] = [
      {
        id: 'plan1', name: 'Basic', monthlyPrice: 50, items: [{ skuId: 'sku1', skuName: 'Test', packsPerMonth: 1 }],
        startingSubscribers: 100, monthlyGrowthRate: 10, monthlyChurnRate: 5, included: true, cac: 10,
      },
      {
        id: 'plan2', name: 'Pro', monthlyPrice: 100, items: [{ skuId: 'sku1', skuName: 'Test', packsPerMonth: 2 }],
        startingSubscribers: 50, monthlyGrowthRate: 5, monthlyChurnRate: 2, included: true, cac: 20,
      },
    ]
    const state = makeState({ subscriptionPlans: plans })
    const r = calculate(state)

    // Plan1 month 1: 100 subs * 50 = 5000
    // Plan2 month 1: 50 subs * 100 = 5000
    expect(r.cashFlow.months[0].subscriptionRevenue).toBeCloseTo(10000, 0)

    // Plan1 month 2: 100 * 1.10 - 100 * 0.05 = 105 => 5250
    // Plan2 month 2: 50 * 1.05 - 50 * 0.02 = 51.5 => 5150
    expect(r.cashFlow.months[1].subscriptionRevenue).toBeCloseTo(10400, 0)

    // Cash flow subscription revenue should match subscriptionSummary
    for (let m = 0; m < 12; m++) {
      let expectedSubRev = 0
      for (const plan of r.subscriptionSummary.plans) {
        expectedSubRev += plan.months[m].monthlyRevenue
      }
      expect(r.cashFlow.months[m].subscriptionRevenue).toBeCloseTo(expectedSubRev, 4)
    }
  })
})

describe('Fix 7: hierarchy RSM/VP/President counts each SP once per manager', () => {
  it('RSM with multiple channel flags counts assigned SP only once per channel', () => {
    const state = makeState({
      commissions: {
        president: { name: 'Pres', type: 'pctGrossRev', val: 0, baseSalary: 0, chR: false, chW: false, chD: false },
        vps: [],
        rsms: [
          { id: 'rsm1', name: 'RSM1', type: 'pctGrossRev', val: 10, baseSalary: 0, chR: true, chW: true, chD: true, assignedVP: '' },
        ],
        sps: [
          {
            id: 'sp1', name: 'Alice', type: 'pctGrossRev', val: 0, baseSalary: 0,
            chR: true, chW: true, chD: true, assignedRSM: 'rsm1', assignedVp_R: '', assignedVp_W: '', assignedVp_D: '',
            bonuses: [],
          },
        ],
      },
    })
    const r = calculate(state)
    // SP gets 1/1 of each channel (since only 1 SP per channel)
    // total grossRev = R rev + W rev + D rev (from monthly volumes)
    // R: 500 * 100 = 50000; W: 300 * 80 = 24000; D: 200 * 72 = 14400
    // SP grossRev = 50000 + 24000 + 14400 = 88400
    // RSM should get 10% of SP's grossRev counted ONCE per matching channel
    // Since RSM has all channels and SP has all channels, RSM gets full 88400
    const expectedRsmOverride = 88400 * 0.1
    expect(r.commissionResults.rsms[0].overridePay).toBeCloseTo(expectedRsmOverride, 4)
  })

  it('VP with multiple channel assignments counts each SP only once', () => {
    const state = makeState({
      commissions: {
        president: { name: 'Pres', type: 'pctGrossRev', val: 0, baseSalary: 0, chR: false, chW: false, chD: false },
        vps: [
          { id: 'vp1', name: 'VP1', type: 'pctGrossRev', val: 10, baseSalary: 0, chR: true, chW: true, chD: true, includePres: false },
        ],
        rsms: [],
        sps: [
          {
            id: 'sp1', name: 'Alice', type: 'pctGrossRev', val: 0, baseSalary: 0,
            chR: true, chW: true, chD: true, assignedRSM: '', assignedVp_R: 'vp1', assignedVp_W: 'vp1', assignedVp_D: 'vp1',
            bonuses: [],
          },
        ],
      },
    })
    const r = calculate(state)
    const expectedVpOverride = 88400 * 0.1
    expect(r.commissionResults.vps[0].overridePay).toBeCloseTo(expectedVpOverride, 4)
  })
})

describe('Fix 8: gross/net override basis consistent with UI promise', () => {
  it('gross basis uses full revenue', () => {
    const state = makeState({
      overrides: [
        {
          id: 'o1', name: 'Gross Override', percentage: 10,
          channels: { retail: true, wholesale: false, distributor: false, affiliate: false },
          basis: 'gross', enabled: true,
        },
      ],
    })
    const r = calculate(state)
    // revenueR = 5000 (from order 100 packs * 50% * $100)
    // 10% of 5000 = 500
    expect(r.overrides.totalOverrideCost).toBeCloseTo(500, 0)
  })

  it('net basis uses revenue less COGS', () => {
    const state = makeState({
      overrides: [
        {
          id: 'o1', name: 'Net Override', percentage: 10,
          channels: { retail: true, wholesale: false, distributor: false, affiliate: false },
          basis: 'net', enabled: true,
        },
      ],
    })
    const r = calculate(state)
    // revenueR = 5000, cogs = 20 * 50 = 1000
    // net = 5000 - 1000 = 4000
    expect(r.overrides.totalOverrideCost).toBeCloseTo(400, 4)
  })
})

describe('Fix 9: cash COGS timing uses ingredient supplierPaymentDays and lead time', () => {
  it('COGS paid after leadTime + maxSupplierPaymentDays', () => {
    const state = makeState({
      inventoryLeadTimeDays: 15,
      ingredients: [{ ...baseIng, supplierPaymentDays: 45 }],
    })
    const r = calculate(state)
    // delay = ceil((15 + 45) / 30) = ceil(60/30) = 2
    // month 1, 2: no COGS; month 3+: COGS paid
    expect(r.cashFlow.months[0].cogsPaid).toBe(0)
    expect(r.cashFlow.months[1].cogsPaid).toBe(0)
    expect(r.cashFlow.months[2].cogsPaid).toBeGreaterThan(0)
  })

  it('uses max supplierPaymentDays across ingredients', () => {
    const state = makeState({
      inventoryLeadTimeDays: 10,
      ingredients: [
        { ...baseIng, id: 'ing1', supplierPaymentDays: 15 },
        { ...baseIng, id: 'ing2', supplierPaymentDays: 60, mgPerUnit: 50 },
      ],
    })
    const r = calculate(state)
    // delay = ceil((10 + 60) / 30) = ceil(70/30) = 3
    expect(r.cashFlow.months[0].cogsPaid).toBe(0)
    expect(r.cashFlow.months[1].cogsPaid).toBe(0)
    expect(r.cashFlow.months[2].cogsPaid).toBe(0)
    expect(r.cashFlow.months[3].cogsPaid).toBeGreaterThan(0)
  })
})

describe('Fix 10: affiliate flat_per_order guards avgOrderPacks<=0', () => {
  it('returns 0 commission per pack when avgOrderPacks is 0', () => {
    const state = makeState({
      affiliate: {
        enabled: true,
        tiers: [
          {
            id: 't1', name: 'Tier1', initialType: 'flat_per_order', initialRate: 50,
            initialBasis: 'product_only', subscriptionEnabled: false, subscriptionTiers: [],
            minPayoutThreshold: 0,
          },
        ],
        activeTierId: 't1',
        monthlyNewReferrals: 10,
        avgOrderPacks: 0,
        subscriptionConversionRate: 0,
        cookieDays: 30,
        attributionModel: 'last_click',
        clickToPurchaseRate: 0,
        payoutDayOfMonth: 1,
        payoutDelayMonths: 0,
      },
    })
    const r = calculate(state)
    expect(r.affiliate.initialCommission).toBe(0)
  })

  it('returns 0 commission per pack when avgOrderPacks is negative', () => {
    const state = makeState({
      affiliate: {
        enabled: true,
        tiers: [
          {
            id: 't1', name: 'Tier1', initialType: 'flat_per_order', initialRate: 50,
            initialBasis: 'product_only', subscriptionEnabled: false, subscriptionTiers: [],
            minPayoutThreshold: 0,
          },
        ],
        activeTierId: 't1',
        monthlyNewReferrals: 10,
        avgOrderPacks: -2,
        subscriptionConversionRate: 0,
        cookieDays: 30,
        attributionModel: 'last_click',
        clickToPurchaseRate: 0,
        payoutDayOfMonth: 1,
        payoutDelayMonths: 0,
      },
    })
    const r = calculate(state)
    expect(Math.abs(r.affiliate.initialCommission)).toBe(0)
  })
})

describe('Fix 11: subscription COGS uses effective MOQ cost helper', () => {
  it('applies MOQ tier discount to subscription ingredient costs', () => {
    const ingWithMoq: Ingredient = {
      id: 'ing1',
      name: 'Bulk Ing',
      mgPerUnit: 100,
      costPerMg: 0.02,
      supplierPaymentDays: 30,
      moqTiers: [
        { minOrderMg: 1_000_000, costPerMg: 0.005 }, // much cheaper at scale
      ],
    }
    const plan: SubscriptionPlan = {
      id: 'plan1', name: 'Basic', monthlyPrice: 50,
      items: [{ skuId: 'sku1', skuName: 'Test', packsPerMonth: 2 }],
      startingSubscribers: 1000, monthlyGrowthRate: 0, monthlyChurnRate: 0,
      included: true, cac: 10,
    }
    const state = makeState({
      ingredients: [ingWithMoq],
      subscriptionPlans: [plan],
    })
    const r = calculate(state)
    // Annual packs = 1000 * 2 * 12 = 24000 packs
    // mg per pack = 100 * 10 = 1000 mg
    // total annual mg = 24,000,000 mg -> qualifies for MOQ tier
    // effective cost = 0.005
    // packaging cost per pack = 1 * (10/1) = 10
    // cogs per subscriber month = (pkg + ing) * 2 = (10 + 0.005*1000) * 2 = (10+5)*2 = 30
    // monthly COGS = 1000 * 30 = 30000
    expect(r.subscriptionSummary.plans[0].months[0].monthlyCOGS).toBeCloseTo(30000, 0)
  })
})

describe('Fix 12: commission operating-profit uses channel-specific overhead and shipping', () => {
  it('uses per-channel overhead in totalOpProfit', () => {
    const state = makeState({
      ohR: true,
      ohW: false,
      ohD: true,
      commissions: {
        president: { name: 'Pres', type: 'pctGrossRev', val: 0, baseSalary: 0, chR: false, chW: false, chD: false },
        vps: [],
        rsms: [],
        sps: [],
      },
    })
    const r = calculate(state)
    // Independent calculation from raw inputs:
    // monthlyPacks: R=500, W=300, D=200
    // ohR=true, ohW=false, ohD=true => ohChannelsActive=2, includedMonthlyVolume=700
    // ohPerPackR = ohPerPackD = 3000/700 ≈ 4.2857, ohPerPackW = 0
    // shipPerPackR = 5, shipPerPackW = 3, shipPerPackD = 2
    // gpR = 80, gpW = 60, gpD = 52
    // totalOpProfit = (80-4.2857-5)*500 + (60-0-3)*300 + (52-4.2857-2)*200
    //               = 70.7143*500 + 57*300 + 45.7143*200
    //               = 35357.15 + 17100 + 9142.86 = 61600
    expect(r.commissionResults.totalOpProfit).toBeCloseTo(61600, 0)
  })
})

// ═══════════════════════════════════════════════════════════════════════════════
// NEW REGRESSION TESTS for the additional 8 engine defects
// ═══════════════════════════════════════════════════════════════════════════════

describe('Issue 1: calculateCampaignImpact uses channel-specific monthly packs', () => {
  it('retail-only campaign uses retail monthly packs not total volume', () => {
    const state = makeState({
      monthlyVolumes: [{ skuId: 'sku1', qty: 1000 }],
      campaigns: [
        {
          id: 'c1', name: 'Summer Sale', discountPercent: 20, durationWeeks: 4,
          affectedChannels: { retail: true, wholesale: false, distributor: false },
          expectedVolumeUplift: 10,
        },
      ],
    })
    const r = calculate(state)
    // monthlyPacksR = 500, monthlyPacksW = 300, monthlyPacksD = 200
    // Retail normal weekly = 500 / (52/12)
    // volumeMultiplier = 1.1
    // campaignWeeklyVolume = (500/(52/12)) * 1.1
    // discountedPrice = 100 * 0.8 = 80
    // normalRev = (500/(52/12)) * 100 * 4
    // campaignRev = (500/(52/12)) * 1.1 * 80 * 4
    // revenueAtRisk = normalRev - campaignRev = (500/(52/12))*4*(100 - 88)
    const normalWeekly = 500 / (52 / 12)
    const expectedRevenueAtRisk = normalWeekly * 4 * (100 - 100 * 0.8 * 1.1)
    expect(r.campaignImpact.totalRevenueAtRisk).toBeCloseTo(expectedRevenueAtRisk, 0)
    expect(r.campaignImpact.affectedChannels).toContain('Retail')
    expect(r.campaignImpact.affectedChannels).not.toContain('Wholesale')
    expect(r.campaignImpact.affectedChannels).not.toContain('Distributor')
  })

  it('wholesale campaign uses wholesale monthly packs', () => {
    const state = makeState({
      monthlyVolumes: [{ skuId: 'sku1', qty: 1000 }],
      campaigns: [
        {
          id: 'c1', name: 'W Sale', discountPercent: 15, durationWeeks: 2,
          affectedChannels: { retail: false, wholesale: true, distributor: false },
          expectedVolumeUplift: 5,
        },
      ],
    })
    const r = calculate(state)
    // Should use W=300 monthly packs, not total 1000
    const normalWeekly = 300 / (52 / 12)
    const discountedPrice = 100 * 0.8 * 0.85 // 68
    const expectedRevenueAtRisk = normalWeekly * 2 * (80 - discountedPrice * 1.05)
    expect(r.campaignImpact.totalRevenueAtRisk).toBeCloseTo(expectedRevenueAtRisk, 0)
  })
})

describe('Issue 2: commission totalOpProfit uses coherent monthly/channel fields', () => {
  it('uses monthly-based per-pack GP when order qty differs from monthly volume', () => {
    // Add a second SKU with different monthly volume to create divergence
    const sku2: SKU = {
      id: 'sku2', name: 'SKU-B', unitsPerPack: 5, retailPrice: 200,
      mixR: 100, mixW: 0, mixD: 0,
      packaging: [{ id: 'p2', name: 'Small Box', costPerUnit: 2, unitsPerLayer: 1, weightPerUnit: 5, included: true }],
    }
    const ing2: Ingredient = {
      id: 'ing2', name: 'Premium', mgPerUnit: 50, costPerMg: 0.02,
      supplierPaymentDays: 30, moqTiers: [],
    }
    const state = makeState({
      skus: [baseSku, sku2],
      order: [{ skuId: 'sku1', qty: 100 }, { skuId: 'sku2', qty: 10 }],
      ingredients: [baseIng, ing2],
      monthlyVolumes: [{ skuId: 'sku1', qty: 1000 }, { skuId: 'sku2', qty: 500 }],
      commissions: {
        president: { name: 'Pres', type: 'pctGrossRev', val: 0, baseSalary: 0, chR: false, chW: false, chD: false },
        vps: [], rsms: [], sps: [],
      },
    })
    const r = calculate(state)

    // Independent monthly-based calculation:
    // All ingredients apply to all SKUs:
    // SKU1 monthly: 1000 packs, mix 50/30/20 -> R=500, W=300, D=200
    //   cogs1 = (100*0.01*10 + 50*0.02*10) + (1*10) = (10+10)+10 = 30
    // SKU2 monthly: 500 packs, mix 100/0/0 -> R=500
    //   cogs2 = (100*0.01*5 + 50*0.02*5) + (2*5) = (5+5)+10 = 20
    // Monthly revenue R = 500*100 + 500*200 = 150000
    // Monthly GP R = 500*(100-30) + 500*(200-20) = 35000 + 90000 = 125000
    // monthlyPriceR = 150000/1000 = 150
    // monthlyGpPerPackR = 125000/1000 = 125
    // monthlyPacksR = 1000, monthlyPacksW = 300, monthlyPacksD = 200
    // ohPerPack = 3000 / 1500 = 2
    // totalOpProfit = (125 - 2 - 5)*1000 + (50 - 2 - 3)*300 + (42 - 2 - 2)*200
    //               = 118000 + 13500 + 7600 = 139100
    expect(r.commissionResults.totalOpProfit).toBeCloseTo(139100, 0)
  })
})

describe('Issue 3: cash-flow COGS uses effective MOQ pricing for monthly production volume', () => {
  it('cash flow cogsPaid uses monthly-based MOQ cost not order-based', () => {
    const ingWithMoq: Ingredient = {
      id: 'ing1', name: 'Bulk', mgPerUnit: 100, costPerMg: 0.1,
      supplierPaymentDays: 30,
      moqTiers: [{ minOrderMg: 500_000, costPerMg: 0.01 }],
    }
    const state = makeState({
      ingredients: [ingWithMoq],
      // Order is small (100 packs * 1000 mg = 100,000 mg) — does NOT qualify for MOQ
      // Monthly is large (1000 packs * 1000 mg = 1,000,000 mg) — DOES qualify for MOQ
      order: [{ skuId: 'sku1', qty: 100 }],
      monthlyVolumes: [{ skuId: 'sku1', qty: 1000 }],
      inventoryLeadTimeDays: 0,
      customerPaymentTerms: { retailDays: 0, wholesaleDays: 0, distributorDays: 0 },
    })
    const r = calculate(state)

    // Order-based COGS per pack = 100*0.1*10 + 1*10 = 110
    // Monthly-based COGS per pack = 100*0.01*10 + 1*10 = 20
    // Cash flow should use monthly-based = 20 * 1000 = 20000
    const expectedMonthlyCogs = 20 * 1000
    expect(r.cashFlow.months[1].cogsPaid).toBeCloseTo(expectedMonthlyCogs, 0)

    // Order-based COGS (for order/PO view) should still use order-based
    expect(r.cogsPerPack).toBeCloseTo(110, 0)
  })
})

describe('Issue 4: commission operating profit excludes disabled channels', () => {
  it('totalOpProfit excludes wholesale when includeW=false', () => {
    const state = makeState({
      includeR: true,
      includeW: false,
      includeD: true,
      commissions: {
        president: { name: 'Pres', type: 'pctGrossRev', val: 0, baseSalary: 0, chR: false, chW: false, chD: false },
        vps: [], rsms: [], sps: [],
      },
    })
    const r = calculate(state)
    // Independent: only R and D channels contribute to totalOpProfit
    // But overhead is still allocated across all oh-enabled channels (R,W,D all true in makeState)
    // monthlyPacksR=500, monthlyPacksW=300, monthlyPacksD=200 => includedMonthlyVolume=1000
    // ohPerPack = 3000/1000 = 3
    // gpR=80, gpD=52; shipR=5, shipD=2
    // totalOpProfit = (80 - 3 - 5)*500 + (52 - 3 - 2)*200
    //               = 36000 + 9400 = 45400
    const expected = (80 - 3 - 5) * 500 + (52 - 3 - 2) * 200
    expect(r.commissionResults.totalOpProfit).toBeCloseTo(expected, 0)
  })

  it('totalOpProfit is zero when all channels disabled', () => {
    const state = makeState({
      includeR: false,
      includeW: false,
      includeD: false,
      commissions: {
        president: { name: 'Pres', type: 'pctGrossRev', val: 0, baseSalary: 0, chR: false, chW: false, chD: false },
        vps: [], rsms: [], sps: [],
      },
    })
    const r = calculate(state)
    expect(r.commissionResults.totalOpProfit).toBe(0)
  })
})

describe('Issue 5: hierarchy RSM aggregation honors channel flags', () => {
  it('RSM with chR only gets only R-channel revenue from assigned SP', () => {
    const state = makeState({
      commissions: {
        president: { name: 'Pres', type: 'pctGrossRev', val: 0, baseSalary: 0, chR: false, chW: false, chD: false },
        vps: [],
        rsms: [
          { id: 'rsm1', name: 'RSM1', type: 'pctGrossRev', val: 10, baseSalary: 0, chR: true, chW: false, chD: false, assignedVP: '' },
        ],
        sps: [
          {
            id: 'sp1', name: 'Alice', type: 'pctGrossRev', val: 0, baseSalary: 0,
            chR: true, chW: true, chD: true, assignedRSM: 'rsm1', assignedVp_R: '', assignedVp_W: '', assignedVp_D: '',
            bonuses: [],
          },
        ],
      },
    })
    const r = calculate(state)
    // SP gets grossRev across all channels: R=50000, W=24000, D=14400 => total=88400
    // But RSM only has chR=true, so should only get SP's R-channel grossRev = 50000
    // RSM override = 10% of 50000 = 5000
    expect(r.commissionResults.rsms[0].overridePay).toBeCloseTo(5000, 0)
  })

  it('RSM with chR+chW gets R+W channel revenue but not D', () => {
    const state = makeState({
      commissions: {
        president: { name: 'Pres', type: 'pctGrossRev', val: 0, baseSalary: 0, chR: false, chW: false, chD: false },
        vps: [],
        rsms: [
          { id: 'rsm1', name: 'RSM1', type: 'pctGrossRev', val: 10, baseSalary: 0, chR: true, chW: true, chD: false, assignedVP: '' },
        ],
        sps: [
          {
            id: 'sp1', name: 'Alice', type: 'pctGrossRev', val: 0, baseSalary: 0,
            chR: true, chW: true, chD: true, assignedRSM: 'rsm1', assignedVp_R: '', assignedVp_W: '', assignedVp_D: '',
            bonuses: [],
          },
        ],
      },
    })
    const r = calculate(state)
    // RSM gets R+W = 50000 + 24000 = 74000
    // Override = 10% of 74000 = 7400
    expect(r.commissionResults.rsms[0].overridePay).toBeCloseTo(7400, 0)
  })

  it('SP with chW=false does not contribute W revenue to RSM even if RSM has chW', () => {
    const state = makeState({
      commissions: {
        president: { name: 'Pres', type: 'pctGrossRev', val: 0, baseSalary: 0, chR: false, chW: false, chD: false },
        vps: [],
        rsms: [
          { id: 'rsm1', name: 'RSM1', type: 'pctGrossRev', val: 10, baseSalary: 0, chR: true, chW: true, chD: false, assignedVP: '' },
        ],
        sps: [
          {
            id: 'sp1', name: 'Alice', type: 'pctGrossRev', val: 0, baseSalary: 0,
            chR: true, chW: false, chD: true, assignedRSM: 'rsm1', assignedVp_R: '', assignedVp_W: '', assignedVp_D: '',
            bonuses: [],
          },
        ],
      },
    })
    const r = calculate(state)
    // SP only has chR=true, so even though RSM has chW=true, SP contributes nothing for W
    // RSM gets only R = 50000, override = 5000
    expect(r.commissionResults.rsms[0].overridePay).toBeCloseTo(5000, 0)
  })
})

describe('Issue 6: tests use independent numeric expectations', () => {
  it('blended break-even uses independently computed expected value', () => {
    const state = makeState()
    const r = calculate(state)
    // Compute expected bopp from raw inputs, not from result fields
    const monthlyPacksR = 500
    const monthlyPacksW = 300
    const monthlyPacksD = 200
    const totalMonthlyPacks = monthlyPacksR + monthlyPacksW + monthlyPacksD
    const bgpp = (monthlyPacksR * RAW_GP_R + monthlyPacksW * RAW_GP_W + monthlyPacksD * RAW_GP_D) / totalMonthlyPacks
    const shipBlended = (monthlyPacksR * 5 + monthlyPacksW * 3 + monthlyPacksD * 2) / totalMonthlyPacks
    const ohPerPack = 3000 / totalMonthlyPacks
    const expectedBopp = bgpp - ohPerPack - shipBlended
    expect(r.bopp).toBeCloseTo(expectedBopp, 4)
  })

  it('commission totalOpProfit uses independently computed expected value', () => {
    const state = makeState({
      ohR: true, ohW: false, ohD: true,
      commissions: {
        president: { name: 'Pres', type: 'pctGrossRev', val: 0, baseSalary: 0, chR: false, chW: false, chD: false },
        vps: [], rsms: [], sps: [],
      },
    })
    const r = calculate(state)
    // Independent computation from raw inputs
    // ohR=true, ohW=false, ohD=true => ohChannelsActive=2, includedMonthlyVolume=700
    const monthlyPacksR = 500
    const monthlyPacksW = 300
    const monthlyPacksD = 200
    const ohPerPackR = 3000 / 700
    const ohPerPackW = 0
    const ohPerPackD = 3000 / 700
    const expected =
      (RAW_GP_R - ohPerPackR - 5) * monthlyPacksR +
      (RAW_GP_W - ohPerPackW - 3) * monthlyPacksW +
      (RAW_GP_D - ohPerPackD - 2) * monthlyPacksD
    expect(r.commissionResults.totalOpProfit).toBeCloseTo(expected, 4)
  })
})

describe('Issue 7: subscription cash flow reuses authoritative projection', () => {
  it('cash flow subscription revenue matches subscriptionSummary for every month', () => {
    const plans: SubscriptionPlan[] = [
      {
        id: 'plan1', name: 'Basic', monthlyPrice: 30,
        items: [{ skuId: 'sku1', skuName: 'Test', packsPerMonth: 1 }],
        startingSubscribers: 200, monthlyGrowthRate: 5, monthlyChurnRate: 2,
        included: true, cac: 15,
      },
      {
        id: 'plan2', name: 'Premium', monthlyPrice: 60,
        items: [{ skuId: 'sku1', skuName: 'Test', packsPerMonth: 2 }],
        startingSubscribers: 100, monthlyGrowthRate: 8, monthlyChurnRate: 3,
        included: true, cac: 25,
      },
    ]
    const state = makeState({ subscriptionPlans: plans })
    const r = calculate(state)

    for (let m = 0; m < 12; m++) {
      let expectedSubRev = 0
      for (const plan of r.subscriptionSummary.plans) {
        expectedSubRev += plan.months[m].monthlyRevenue
      }
      expect(r.cashFlow.months[m].subscriptionRevenue).toBeCloseTo(expectedSubRev, 4)
    }
  })

  it('subscription cash flow does not duplicate growth/churn logic independently', () => {
    // The test above proves reuse; this test validates a specific month with hand-verified numbers
    const plan: SubscriptionPlan = {
      id: 'plan1', name: 'Basic', monthlyPrice: 100,
      items: [{ skuId: 'sku1', skuName: 'Test', packsPerMonth: 1 }],
      startingSubscribers: 100, monthlyGrowthRate: 10, monthlyChurnRate: 5,
      included: true, cac: 20,
    }
    const state = makeState({ subscriptionPlans: [plan] })
    const r = calculate(state)

    // Month 1: 100 subs * $100 = $10000
    expect(r.cashFlow.months[0].subscriptionRevenue).toBeCloseTo(10000, 0)
    // Month 2: 100 + 10 - 5 = 105 subs * $100 = $10500
    expect(r.cashFlow.months[1].subscriptionRevenue).toBeCloseTo(10500, 0)
    // Month 3: 105 * 1.10 - 105 * 0.05 = 110.25 subs * $100 = $11025
    expect(r.cashFlow.months[2].subscriptionRevenue).toBeCloseTo(11025, 0)
  })
})

describe('Issue 8: getSkuMonthlyVolume returns 0 for missing entries', () => {
  it('returns 0 when sku has no monthly volume entry', () => {
    const volumes = [{ skuId: 'sku1', qty: 500 }]
    expect(getSkuMonthlyVolume('sku2', volumes)).toBe(0)
  })

  it('returns the qty when sku has an entry', () => {
    const volumes = [{ skuId: 'sku1', qty: 500 }]
    expect(getSkuMonthlyVolume('sku1', volumes)).toBe(500)
  })

  it('returns 0 for qty of 0', () => {
    const volumes = [{ skuId: 'sku1', qty: 0 }]
    expect(getSkuMonthlyVolume('sku1', volumes)).toBe(0)
  })

  it('returns 0 for negative qty (clamped)', () => {
    const volumes = [{ skuId: 'sku1', qty: -10 }]
    expect(getSkuMonthlyVolume('sku1', volumes)).toBe(0)
  })

  it('totalMonthlyVolume sums correctly with missing entries', () => {
    const state = makeState({
      skus: [
        baseSku,
        { id: 'sku2', name: 'SKU2', unitsPerPack: 5, retailPrice: 50, mixR: 100, mixW: 0, mixD: 0, packaging: [] },
      ],
      monthlyVolumes: [{ skuId: 'sku1', qty: 1000 }], // sku2 has no entry
    })
    const r = calculate(state)
    // totalMonthlyVolume should be 1000 (sku1) + 0 (sku2 missing) = 1000
    expect(r.totalMonthlyVolume).toBe(1000)
  })
})

// ═══════════════════════════════════════════════════════════════════════════════
// NEW REGRESSION TESTS for the 7 financial-core fixes
// ═══════════════════════════════════════════════════════════════════════════════

describe('Fix 1: subscription COGS included in cash-flow outflow with same delay', () => {
  it('adds subscription monthlyCOGS to cogsPaid after the same delay', () => {
    const plan: SubscriptionPlan = {
      id: 'plan1', name: 'Basic', monthlyPrice: 100,
      items: [{ skuId: 'sku1', skuName: 'Test', packsPerMonth: 1 }],
      startingSubscribers: 100, monthlyGrowthRate: 0, monthlyChurnRate: 0,
      included: true, cac: 20,
    }
    const state = makeState({
      subscriptionPlans: [plan],
      inventoryLeadTimeDays: 15,
      ingredients: [{ ...baseIng, supplierPaymentDays: 45 }],
    })
    const r = calculate(state)
    // delay = ceil((15 + 45) / 30) = 2
    // month 1, 2: no COGS; month 3+: COGS paid (product + subscription)
    const expectedProductCogs = RAW_COGS_PER_PACK * 1000 // monthly volume
    const expectedSubCogs = RAW_COGS_PER_PACK * 100 // 100 subs * 1 pack/sub
    expect(r.cashFlow.months[0].cogsPaid).toBe(0)
    expect(r.cashFlow.months[1].cogsPaid).toBe(0)
    expect(r.cashFlow.months[2].cogsPaid).toBeCloseTo(expectedProductCogs + expectedSubCogs, 0)
  })

  it('default Basic Monthly shows $4999 revenue and ~$6739.70 monthly subscription COGS when included', () => {
    // Replicate default app SKU/ingredient/packaging setup
    const sku: SKU = {
      id: 'sku1', name: 'SKU-A', unitsPerPack: 10, retailPrice: 199.99,
      mixR: 100, mixW: 0, mixD: 0,
      packaging: [
        { id: 'p1', name: 'Primary Container', costPerUnit: 1.75, unitsPerLayer: 1, weightPerUnit: 5, included: true },
        { id: 'p2', name: 'Inner Packaging', costPerUnit: 0.5, unitsPerLayer: 1, weightPerUnit: 2, included: true },
        { id: 'p3', name: 'Outer Box', costPerUnit: 1.5, unitsPerLayer: 1, weightPerUnit: 15, included: true },
        { id: 'p4', name: 'Display Packaging', costPerUnit: 0, unitsPerLayer: 1, weightPerUnit: 0, included: false },
        { id: 'p5', name: 'Shipping Box', costPerUnit: 1.5, unitsPerLayer: 1, weightPerUnit: 50, included: true },
      ],
    }
    const ings: Ingredient[] = [
      { id: 'ing1', name: 'Ingredient 1', mgPerUnit: 2, costPerMg: 0.7, supplierPaymentDays: 30, moqTiers: [] },
      { id: 'ing2', name: 'Ingredient 2', mgPerUnit: 800, costPerMg: 0.000075, supplierPaymentDays: 30, moqTiers: [] },
      { id: 'ing3', name: 'Ingredient 3', mgPerUnit: 198, costPerMg: 0.00015, supplierPaymentDays: 30, moqTiers: [] },
    ]
    const plan: SubscriptionPlan = {
      id: 'plan1', name: 'Basic Monthly', monthlyPrice: 49.99,
      items: [{ skuId: 'sku1', skuName: 'SKU-A', packsPerMonth: 1 }],
      startingSubscribers: 100, monthlyGrowthRate: 5, monthlyChurnRate: 3,
      included: true, cac: 25,
    }
    const state = makeState({
      skus: [sku],
      ingredients: ings,
      subscriptionPlans: [plan],
      order: [{ skuId: 'sku1', qty: 1 }],
      monthlyVolumes: [{ skuId: 'sku1', qty: 1000 }],
    })
    const r = calculate(state)
    // Month 1: 100 subs * $49.99 = $4999 revenue
    expect(r.subscriptionSummary.plans[0].months[0].monthlyRevenue).toBeCloseTo(4999, 2)
    // COGS per pack = ingredient + packaging
    // ing = (2*0.7 + 800*0.000075 + 198*0.00015) * 10 = (1.4 + 0.06 + 0.0297) * 10 = 14.897
    // pkg = (1.75 + 0.5 + 1.5 + 1.5) * 10 = 52.5
    // total = 67.397 per pack * 100 subs = 6739.70
    expect(r.subscriptionSummary.plans[0].months[0].monthlyCOGS).toBeCloseTo(6739.70, 2)
  })
})

describe('Fix 2: cashBreakevenMonth is first month of final positive run through month 12', () => {
  it('returns month 1 when all 12 months end positive', () => {
    const state = makeState({
      startingCashBalance: 100000,
      customerPaymentTerms: { retailDays: 0, wholesaleDays: 0, distributorDays: 0 },
      inventoryLeadTimeDays: 0,
      overhead: [],
      includeShip: false,
      monthlyVolumes: [{ skuId: 'sku1', qty: 1000 }],
    })
    const r = calculate(state)
    expect(r.cashFlow.months.every(m => m.endingBalance > 0)).toBe(true)
    expect(r.cashFlow.cashBreakevenMonth).toBe(1)
  })

  it('returns the start of the final positive suffix', () => {
    const state = makeState({
      startingCashBalance: 100000,
      customerPaymentTerms: { retailDays: 30, wholesaleDays: 30, distributorDays: 30 },
      inventoryLeadTimeDays: 0,
      overhead: [],
      includeShip: false,
      monthlyVolumes: [{ skuId: 'sku1', qty: 1000 }],
      capitalExpenditures: [{ id: 'c1', name: 'Big', amount: 160000, month: 1 }],
    })
    const r = calculate(state)
    // Month 1: 100000 - 160000 = -60000 (revenue delayed 30d = 1m, no COGS yet)
    // Month 2: -60000 + 88400 - 20000 = 8400 (revenue + COGS now paid)
    // Months 2-12 positive, so breakeven = 2
    expect(r.cashFlow.months[0].endingBalance).toBeLessThan(0)
    expect(r.cashFlow.months[1].endingBalance).toBeGreaterThan(0)
    expect(r.cashFlow.cashBreakevenMonth).toBe(2)
  })

  it('returns null when month 12 ending balance is not positive', () => {
    const state = makeState({
      startingCashBalance: 1000,
      customerPaymentTerms: { retailDays: 60, wholesaleDays: 60, distributorDays: 60 },
      inventoryLeadTimeDays: 0,
      overhead: [{ id: 'oh1', name: 'Big', cost: 5000 }],
      monthlyVolumes: [{ skuId: 'sku1', qty: 0 }],
      includeR: false, includeW: false, includeD: false,
    })
    const r = calculate(state)
    expect(r.cashFlow.months[11].endingBalance).toBeLessThanOrEqual(0)
    expect(r.cashFlow.cashBreakevenMonth).toBeNull()
  })


})

describe('Fix 3: money3 preserves small nonzero values', () => {
  it('does not round 0.0001 to $0', () => {
    expect(money3(0.0001)).toBe('$0.0001')
  })

  it('does not round 0.000075 to $0', () => {
    expect(money3(0.000075)).toBe('$0.000075')
  })

  it('still trims trailing zeros for normal values', () => {
    expect(money3(12.340)).toBe('$12.34')
    expect(money3(12.300)).toBe('$12.3')
    expect(money3(12.000)).toBe('$12')
  })

  it('preserves negative signs for small values', () => {
    expect(money3(-0.0001)).toBe('-$0.0001')
  })

  it('formats larger small values with 3-decimal precision', () => {
    expect(money3(0.001)).toBe('$0.001')
    expect(money3(0.0005)).toBe('$0.001')
  })
})

describe('Fix 4: subscription projections retain fractional subscribers', () => {
  it('avoids permanent zero growth for small subscriber bases', () => {
    const plan: SubscriptionPlan = {
      id: 'plan1', name: 'Micro', monthlyPrice: 10,
      items: [{ skuId: 'sku1', skuName: 'Test', packsPerMonth: 1 }],
      startingSubscribers: 1, monthlyGrowthRate: 10, monthlyChurnRate: 5,
      included: true, cac: 5,
    }
    const state = makeState({ subscriptionPlans: [plan] })
    const r = calculate(state)
    // With fractional: month 1 ending: 1*1.10 - 1*0.05 = 1.05, month 2 ending: 1.05*1.10 - 1.05*0.05 = 1.1025
    // With Math.round: month 1: 1, month 2: 1 + 0 - 0 = 1 (stuck forever)
    expect(r.subscriptionSummary.plans[0].months[0].endingSubscribers).toBeCloseTo(1.05, 4)
    expect(r.subscriptionSummary.plans[0].months[1].endingSubscribers).toBeCloseTo(1.1025, 4)
  })

  it('multi-plan growth/churn behavior is preserved with fractions', () => {
    const plans: SubscriptionPlan[] = [
      {
        id: 'plan1', name: 'Basic', monthlyPrice: 50,
        items: [{ skuId: 'sku1', skuName: 'Test', packsPerMonth: 1 }],
        startingSubscribers: 100, monthlyGrowthRate: 10, monthlyChurnRate: 5,
        included: true, cac: 10,
      },
      {
        id: 'plan2', name: 'Pro', monthlyPrice: 100,
        items: [{ skuId: 'sku1', skuName: 'Test', packsPerMonth: 2 }],
        startingSubscribers: 50, monthlyGrowthRate: 5, monthlyChurnRate: 2,
        included: true, cac: 20,
      },
    ]
    const state = makeState({ subscriptionPlans: plans })
    const r = calculate(state)

    // Plan1 month 1 ending: 100 * 1.10 - 100 * 0.05 = 105
    expect(r.subscriptionSummary.plans[0].months[0].endingSubscribers).toBeCloseTo(105, 4)
    // Plan2 month 1 ending: 50 * 1.05 - 50 * 0.02 = 51.5
    expect(r.subscriptionSummary.plans[1].months[0].endingSubscribers).toBeCloseTo(51.5, 4)
    // Combined month 2 revenue (starting subs = month 1 ending): 105*50 + 51.5*100 = 5250 + 5150 = 10400
    expect(r.cashFlow.months[1].subscriptionRevenue).toBeCloseTo(10400, 4)
  })
})

describe('Fix 5: shipping materials cash outflow independent of employee toggle', () => {
  it('includes shipping materials even when shippingEmployeesEnabled is false', () => {
    const state = makeState({
      shippingEmployeesEnabled: false,
      shippingMaterials: [{ id: 'm1', name: 'Boxes', costPerPack: 0.5 }],
      monthlyVolumes: [{ skuId: 'sku1', qty: 1000 }],
    })
    const r = calculate(state)
    expect(r.cashFlow.months[0].shippingMaterialsTotal).toBeCloseTo(0.5 * 1000, 4)
  })

  it('still respects toggle for shipping salaries and bonuses', () => {
    const emp: ShippingEmployee = {
      id: 's1', name: 'Ship', title: 'Shipper', isHourly: false, salary: 2000,
      hourlyRate: 0, hoursPerWeek: 0, perItemBonus: 0, perItemBonusEnabled: false,
    }
    const state = makeState({
      shippingEmployeesEnabled: false,
      shippingEmployees: [emp],
      shippingMaterials: [{ id: 'm1', name: 'Boxes', costPerPack: 0.5 }],
    })
    const r = calculate(state)
    expect(r.cashFlow.months[0].shippingSalaryTotal).toBe(0)
    expect(r.cashFlow.months[0].shippingBonusTotal).toBe(0)
    expect(r.cashFlow.months[0].shippingMaterialsTotal).toBeGreaterThan(0)
  })
})

describe('Fix 6: month/week conversion uses exact 52/12', () => {
  it('campaign impact weekly volume uses 52/12', () => {
    const state = makeState({
      monthlyVolumes: [{ skuId: 'sku1', qty: 1000 }],
      campaigns: [
        {
          id: 'c1', name: 'Sale', discountPercent: 10, durationWeeks: 4,
          affectedChannels: { retail: true, wholesale: false, distributor: false },
          expectedVolumeUplift: 0,
        },
      ],
    })
    const r = calculate(state)
    // With no uplift, revenueAtRisk = normalRev - campaignRev
    // normalRev = (1000*0.5)/(52/12) * 100 * 4
    // campaignRev = same (no uplift) * 90 * 4
    // revenueAtRisk = (1000*0.5)/(52/12) * 4 * (100 - 90)
    const weeksPerMonth = 52 / 12
    const normalWeekly = 500 / weeksPerMonth
    const expected = normalWeekly * 4 * (100 - 90)
    expect(r.campaignImpact.totalRevenueAtRisk).toBeCloseTo(expected, 4)
  })

  it('weekly cash flow interpolation uses 52/12', () => {
    const state = makeState({
      customerPaymentTerms: { retailDays: 0, wholesaleDays: 0, distributorDays: 0 },
      inventoryLeadTimeDays: 0,
      overhead: [],
      includeShip: false,
    })
    const r = calculate(state)
    expect(r.cashFlow.weekly).toBeDefined()
    const weekly = r.cashFlow.weekly!
    const weeksPerMonth = 52 / 12
    // Week 1 should map to month 1
    expect(weekly[0].cashIn).toBeCloseTo(r.cashFlow.months[0].cashIn / weeksPerMonth, 4)
    // Week 5 should map to month 2 (since week 5 is in the second month block)
    expect(weekly[4].cashIn).toBeCloseTo(r.cashFlow.months[1].cashIn / weeksPerMonth, 4)
  })
})

describe('Fix 7: zero monthly volume shows 0 per-pack overhead', () => {
  it('ohPerPack is 0 when included monthly volume is 0', () => {
    const state = makeState({
      monthlyVolumes: [{ skuId: 'sku1', qty: 0 }],
      ohR: true, ohW: true, ohD: true,
    })
    const r = calculate(state)
    expect(r.ohPerPack).toBe(0)
    expect(r.ohPerPackR).toBe(0)
    expect(r.ohPerPackW).toBe(0)
    expect(r.ohPerPackD).toBe(0)
  })

  it('total fixed overhead remains intact for break-even', () => {
    const state = makeState({
      monthlyVolumes: [{ skuId: 'sku1', qty: 0 }],
      ohR: true, ohW: true, ohD: true,
      beIncludeOverhead: true,
    })
    const r = calculate(state)
    // Break-even should still use the full overhead
    expect(r.ohTotal).toBe(3000)
    // But per-pack overhead is 0 since no volume
    expect(r.ohPerPack).toBe(0)
  })

  it('cash flow still pays full overhead even at zero volume', () => {
    const state = makeState({
      monthlyVolumes: [{ skuId: 'sku1', qty: 0 }],
      ohR: true, ohW: true, ohD: true,
      includeR: false, includeW: false, includeD: false,
    })
    const r = calculate(state)
    expect(r.cashFlow.months[0].overheadPaid).toBe(3000)
  })
})
