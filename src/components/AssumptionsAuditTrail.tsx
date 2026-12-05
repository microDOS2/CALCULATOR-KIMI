import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ClipboardList } from "lucide-react";
import type { CalculatorState, CalculationResult } from "@/types/calculator";
import { money3 } from "@/lib/calculator";
import { InfoTooltip, FieldHelp } from "@/components/InfoTooltip";
import { FormulaBadge } from "@/components/FormulaTooltip";

interface AssumptionsAuditTrailProps {
  state: CalculatorState;
  result: CalculationResult;
}

interface AuditRow {
  category: string;
  assumption: string;
  value: string;
  impact: string;
  formula?: React.ReactNode;
  isNumeric?: boolean;
}

function buildAuditRows(state: CalculatorState, result: CalculationResult): AuditRow[] {
  const rows: AuditRow[] = [];

  // PRODUCT ASSUMPTIONS
  state.skus.forEach((sku) => {
    rows.push({
      category: "Product",
      assumption: `${sku.name} — Units/Pack`,
      value: sku.unitsPerPack.toString(),
      impact: "Determines pack economics and COGS scaling",
      isNumeric: true,
    });
    rows.push({
      category: "Product",
      assumption: `${sku.name} — Retail Price`,
      value: money3(sku.retailPrice),
      impact: "Sets revenue ceiling for retail channel",
      formula: <>Retail Price = SKU retail price per pack{"\n"}Wholesale Price = Retail × (1 - Wholesale Discount %){"\n"}Distributor Price = Wholesale × (1 - Distributor Discount %)</>,
      isNumeric: true,
    });
  });

  // INGREDIENT ASSUMPTIONS
  state.ingredients.forEach((ing) => {
    const costPerPack = ing.mgPerUnit * ing.costPerMg * (state.skus[0]?.unitsPerPack ?? 1);
    rows.push({
      category: "Ingredients",
      assumption: `${ing.name} — ${ing.mgPerUnit}mg/unit @ ${money3(ing.costPerMg)}/mg`,
      value: `${money3(costPerPack)}/pack`,
      impact: ing.moqTiers?.length > 0
        ? `${ing.moqTiers.length} MOQ tiers for volume pricing`
        : "Fixed cost per mg",
      formula: <>Ingredient Cost/Pack = mgPerUnit × costPerMg × unitsPerPack{"\n"}= {ing.mgPerUnit} × {money3(ing.costPerMg)} × {state.skus[0]?.unitsPerPack ?? 1}{"\n"}= {money3(costPerPack)}/pack</>,
      isNumeric: true,
    });
    rows.push({
      category: "Ingredients",
      assumption: `${ing.name} — Supplier Payment`,
      value: `NET ${ing.supplierPaymentDays}`,
      impact: `Cash outflow delayed ${ing.supplierPaymentDays} days after delivery`,
      formula: <>COGS Payment Delay = Inventory Lead Time + max(Supplier Payment Days){"\n"}Cash outflow occurs after {ing.supplierPaymentDays} days post-delivery</>,
    });
  });

  // PACKAGING ASSUMPTIONS
  state.skus.forEach((sku) => {
    sku.packaging.forEach((layer) => {
      if (!layer.included) return;
      const costPerPack = layer.costPerUnit * (sku.unitsPerPack / Math.max(1, layer.unitsPerLayer));
      rows.push({
        category: "Packaging",
        assumption: `${sku.name} — ${layer.name}`,
        value: `${money3(layer.costPerUnit)} x ${layer.unitsPerLayer} units`,
        impact: `${layer.weightPerUnit}g weight contributes to shipping`,
        formula: <>Packaging Cost/Pack = costPerUnit × (unitsPerPack / unitsPerLayer){"\n"}= {money3(layer.costPerUnit)} × ({sku.unitsPerPack} / {layer.unitsPerLayer}){"\n"}= {money3(costPerPack)}/pack</>,
        isNumeric: true,
      });
    });
  });

  // CHANNEL CONFIG — which channels are enabled/disabled
  rows.push({
    category: "Channels",
    assumption: "Retail Channel",
    value: state.includeR ? "ENABLED" : "DISABLED",
    impact: state.includeR
      ? `Revenue source active — ${money3(result.avgPriceR)}/pack`
      : "No retail revenue — user must consciously enable this channel",
    formula: state.includeR ? <>Retail Revenue = Retail Price × Retail Volume Mix{"\n"}= {money3(result.avgPriceR)} × {result.totalPacksR.toLocaleString()} packs</> : undefined,
  });
  rows.push({
    category: "Channels",
    assumption: "Wholesale Channel",
    value: state.includeW ? "ENABLED" : "DISABLED",
    impact: state.includeW
      ? `Revenue source active — ${money3(result.avgPriceW)}/pack`
      : "No wholesale revenue — user must consciously enable this channel",
    formula: state.includeW ? <>Wholesale Price = Retail Price × (1 - {state.wDisc}%){"\n"}= {money3(result.avgPriceW)}/pack</> : undefined,
  });
  rows.push({
    category: "Channels",
    assumption: "Distributor Channel",
    value: state.includeD ? "ENABLED" : "DISABLED",
    impact: state.includeD
      ? `Revenue source active — ${money3(result.avgPriceD)}/pack`
      : "No distributor revenue — user must consciously enable this channel",
    formula: state.includeD ? <>Distributor Price = Wholesale Price × (1 - {state.dDisc}%){"\n"}= {money3(result.avgPriceD)}/pack</> : undefined,
  });
  rows.push({
    category: "Channels",
    assumption: "Wholesale Discount",
    value: `${state.wDisc}%`,
    impact: `Wholesale price = ${money3(result.avgPriceW)}`,
    formula: <>Wholesale Price = Retail Price × (1 - Wholesale Discount %){"\n"}= {money3(result.retail.price)} × (1 - {state.wDisc}%){"\n"}= {money3(result.avgPriceW)}</>,
    isNumeric: true,
  });
  rows.push({
    category: "Channels",
    assumption: "Distributor Discount",
    value: `${state.dDisc}%`,
    impact: `Distributor price = ${money3(result.avgPriceD)}`,
    formula: <>Distributor Price = Wholesale Price × (1 - Distributor Discount %){"\n"}= {money3(result.avgPriceW)} × (1 - {state.dDisc}%){"\n"}= {money3(result.avgPriceD)}</>,
    isNumeric: true,
  });

  // SHIPPING
  if (state.useShippingRateTable) {
    rows.push({
      category: "Shipping",
      assumption: "Retail Weight-Based Shipping",
      value: `${state.shippingRateBrackets.length} brackets`,
      impact: `Retail rate varies by package weight; wholesale/distributor use flat rates`,
      formula: <>Shipping Cost = lookup(totalUnitWeightPerPack, rateBrackets){"\n"}Total Unit Weight = Ingredients (g) + Packaging (g){"\n"}= {result.totalUnitWeightPerPack.toFixed(1)}g</>,
    });
  } else {
    rows.push({
      category: "Shipping",
      assumption: "Flat Shipping/Pack",
      value: money3(state.shippingPerPack),
      impact: `Fixed cost per pack shipped`,
      formula: <>Flat Shipping = ${money3(state.shippingPerPack)} per pack (retail){"\n"}Wholesale: ${money3(state.shippingPerPackW)}/pack | Distributor: ${money3(state.shippingPerPackD)}/pack</>,
      isNumeric: true,
    });
  }

  // OVERHEAD
  state.overhead.forEach((oh) => {
    rows.push({
      category: "Overhead",
      assumption: oh.name,
      value: money3(oh.cost) + "/mo",
      impact: `Allocated: R=${state.ohR ? "Y" : "N"} W=${state.ohW ? "Y" : "N"} D=${state.ohD ? "Y" : "N"}`,
      formula: <>Overhead/Pack = Total Overhead / Volume on channels carrying OH{"\n"}= {money3(result.ohTotal)} / {(state.ohR ? result.totalPacksR : 0) + (state.ohW ? result.totalPacksW : 0) + (state.ohD ? result.totalPacksD : 0)} packs{"\n"}= {money3(result.ohPerPack)}/pack (blended)</>,
      isNumeric: true,
    });
  });

  // TAX
  if (state.retailSalesTaxRate > 0) {
    rows.push({
      category: "Tax",
      assumption: "Retail Sales Tax",
      value: `${state.retailSalesTaxRate}%`,
      impact: `Customer pays ${money3(result.retailPriceWithTax)}`,
      formula: <>Price with Tax = Retail Price × (1 + Tax Rate){"\n"}= {money3(result.avgPriceR)} × (1 + {state.retailSalesTaxRate}%){"\n"}= {money3(result.retailPriceWithTax)}</>,
      isNumeric: true,
    });
  }
  if (state.distributorImportDutyRate > 0) {
    rows.push({
      category: "Tax",
      assumption: "Import Duty (Distributor)",
      value: `${state.distributorImportDutyRate}%`,
      impact: `Adds ${money3(result.distributorImportDuty)} to distributor cost`,
      formula: <>Import Duty = Distributor Price × Duty Rate{"\n"}= {money3(result.avgPriceD)} × {state.distributorImportDutyRate}%{"\n"}= {money3(result.distributorImportDuty)}</>,
      isNumeric: true,
    });
  }

  // VOLUME
  state.monthlyVolumes.forEach((mv) => {
    const sku = state.skus.find((s) => s.id === mv.skuId);
    rows.push({
      category: "Volume",
      assumption: `${sku?.name || mv.skuId} — Monthly Qty`,
      value: mv.qty.toLocaleString(),
      impact: `Mix: R=${(sku?.mixR ?? 0 * 100).toFixed(0)}% W=${(sku?.mixW ?? 0 * 100).toFixed(0)}% D=${(sku?.mixD ?? 0 * 100).toFixed(0)}%`,
      formula: <>Channel Volume = Total Monthly Qty × Channel Mix %{"\n"}Retail: {mv.qty} × {(sku?.mixR ?? 0)}% = {Math.round(mv.qty * (sku?.mixR ?? 0) / 100).toLocaleString()} packs</>,
      isNumeric: true,
    });
  });

  // CASH FLOW
  rows.push({
    category: "Cash Flow",
    assumption: "Starting Cash Balance",
    value: money3(state.startingCashBalance),
    impact: `Initial liquidity for operations`,
    formula: <>Starting Cash = {money3(state.startingCashBalance)}{"\n"}Lowest projected balance: {money3(result.cashFlow.lowestBalance)}</>,
    isNumeric: true,
  });
  rows.push({
    category: "Cash Flow",
    assumption: "Customer Payment Terms",
    value: `R:${state.customerPaymentTerms.retailDays}d W:${state.customerPaymentTerms.wholesaleDays}d D:${state.customerPaymentTerms.distributorDays}d`,
    impact: `Days from sale to cash collection`,
    formula: <>Revenue Delay (months) = ceil(Payment Terms / 30){"\n"}Retail: ceil({state.customerPaymentTerms.retailDays}/30) = {Math.ceil(state.customerPaymentTerms.retailDays / 30)} months{"\n"}Wholesale: ceil({state.customerPaymentTerms.wholesaleDays}/30) = {Math.ceil(state.customerPaymentTerms.wholesaleDays / 30)} months{"\n"}Distributor: ceil({state.customerPaymentTerms.distributorDays}/30) = {Math.ceil(state.customerPaymentTerms.distributorDays / 30)} months</>,
  });
  rows.push({
    category: "Cash Flow",
    assumption: "Inventory Lead Time",
    value: `${state.inventoryLeadTimeDays} days`,
    impact: `Days from PO to delivery — affects cash timing`,
    formula: <>COGS Delay (months) = ceil(Lead Time + max(Supplier Days)) / 30{"\n"}= ceil({state.inventoryLeadTimeDays} + {Math.max(...state.ingredients.map(i => i.supplierPaymentDays), 30)}) / 30</>,
  });
  if (state.debtServiceMonthly > 0) {
    rows.push({
      category: "Cash Flow",
      assumption: "Debt Service",
      value: money3(state.debtServiceMonthly) + "/mo",
      impact: `Fixed monthly loan/debt payment`,
      formula: <>Annual Debt Service = {money3(state.debtServiceMonthly)} × 12 = {money3(state.debtServiceMonthly * 12)}</>,
      isNumeric: true,
    });
  }

  // SUBSCRIPTIONS — show all plans with enabled/disabled status
  state.subscriptionPlans.forEach((plan) => {
    rows.push({
      category: "Subscriptions",
      assumption: `${plan.name} — Status`,
      value: plan.included ? "ENABLED" : "DISABLED",
      impact: plan.included
        ? `${plan.startingSubscribers} starting subs, ${plan.monthlyGrowthRate}% growth, ${money3(plan.monthlyPrice)}/mo`
        : "Plan exists but is not included in projections — user must consciously enable",
      formula: plan.included ? <>MRR = Subscribers × Monthly Price{"\n"}ARR = MRR × 12{"\n"}LTV = Avg Monthly Profit / Monthly Churn Rate</> : undefined,
    });
    if (plan.included) {
      rows.push({
        category: "Subscriptions",
        assumption: `${plan.name} — Churn`,
        value: `${plan.monthlyChurnRate}%/mo`,
        impact: `CAC: ${money3(plan.cac)}`,
        formula: <>Monthly Churn = Starting Subs × Churn %{"\n"}Payback = CAC / Avg Monthly Profit{"\n"}= {money3(plan.cac)} / (MRR - COGS){"\n"}LTV = Avg Monthly Profit / (Churn % / 100)</>,
        isNumeric: true,
      });
    }
  });

  // CAMPAIGNS
  state.campaigns.forEach((camp) => {
    rows.push({
      category: "Campaigns",
      assumption: `${camp.name}`,
      value: `${camp.discountPercent}% off, ${camp.durationWeeks}wk`,
      impact: `${(camp.expectedVolumeUplift * 100).toFixed(0)}% volume uplift, channels: R=${camp.affectedChannels.retail ? "Y" : "N"} W=${camp.affectedChannels.wholesale ? "Y" : "N"} D=${camp.affectedChannels.distributor ? "Y" : "N"}`,
      formula: <>Net Effect = (Discounted Revenue × Uplift) - Normal Revenue{"\n"}Discounted Price = Normal Price × (1 - {camp.discountPercent}%){"\n"}Uplift Volume = Normal Volume × (1 + {(camp.expectedVolumeUplift * 100).toFixed(0)}%)</>,
    });
  });

  // OVERRIDES
  state.overrides.forEach((ov) => {
    if (!ov.enabled) return;
    const channelList = Object.entries(ov.channels)
      .filter(([, v]) => v)
      .map(([k]) => k)
      .join(", ");
    const ovAmount = (result.overrides?.entries.find((e) => e.name === ov.name)?.amount) ?? 0;
    rows.push({
      category: "Overrides",
      assumption: ov.name,
      value: `${ov.percentage}% of ${ov.basis === "gross" ? "gross" : "net"} revenue`,
      impact: `Channels: ${channelList} | Monthly cost: ${money3(ovAmount)}`,
      formula: <>Override Amount = {ov.basis === "net" ? "(Revenue - COGS)" : "Revenue"} × {ov.percentage}%{"\n"}= {money3(ovAmount)} monthly</>,
      isNumeric: true,
    });
  });

  // AFFILIATES
  if (state.affiliate.enabled) {
    const af = state.affiliate;
    const tier = af.tiers.find((t) => t.id === af.activeTierId) || af.tiers[0];
    rows.push({
      category: "Affiliates",
      assumption: "Affiliate Program",
      value: tier ? tier.name : "None",
      impact: `${af.monthlyNewReferrals} monthly referrals, ${af.clickToPurchaseRate}% click-to-purchase`,
      formula: <>Monthly Packs = Referrals × Avg Order Packs{"\n"}= {af.monthlyNewReferrals} × {af.avgOrderPacks}{"\n"}Gross Revenue = Packs × Retail Price</>,
    });
    if (tier) {
      rows.push({
        category: "Affiliates",
        assumption: "Initial Commission",
        value: tier.initialType === "percentage" ? `${tier.initialRate}%` : `${money3(tier.initialRate)}`,
        impact: `Basis: ${tier.initialBasis.replace(/_/g, " ")} | Min payout: ${money3(tier.minPayoutThreshold)}`,
        formula: <>{tier.initialType === "percentage" ? <>Commission = Basis Revenue × {tier.initialRate}%</> : <>Commission = {money3(tier.initialRate)} {tier.initialType === "flat_per_order" ? "/ order" : "/ pack"}</>}{"\n"}Basis: {tier.initialBasis.replace(/_/g, " ")}</>,
        isNumeric: true,
      });
      rows.push({
        category: "Affiliates",
        assumption: "Attribution Model",
        value: af.attributionModel === "first_click" ? "First Click" : "Last Click",
        impact: `Cookie: ${af.cookieDays} days`,
        formula: <>{af.attributionModel === "first_click" ? "First Click" : "Last Click"} attribution credits the affiliate who first/last referred the customer. Cookie expires after {af.cookieDays} days.</>,
      });
      rows.push({
        category: "Affiliates",
        assumption: "Payout Schedule",
        value: `Day ${af.payoutDayOfMonth}`,
        impact: `${af.payoutDelayMonths} month delay | Threshold: ${money3(tier.minPayoutThreshold)}`,
        formula: <>Payout occurs on day {af.payoutDayOfMonth} of each month, with a {af.payoutDelayMonths}-month delay. Minimum threshold: {money3(tier.minPayoutThreshold)}.</>,
      });
    }
  }

  return rows;
}

export function AssumptionsAuditTrail({ state, result }: AssumptionsAuditTrailProps) {
  const rows = useMemo(() => buildAuditRows(state, result), [state, result]);

  // Group by category
  const categories = [...new Set(rows.map((r) => r.category))];

  return (
    <Card className="border-l-4 border-l-slate-400 bg-gradient-to-br from-slate-100 via-slate-50 to-white dark:from-slate-900/30 dark:via-slate-950/20 dark:to-transparent shadow-md">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2 flex-wrap">
          <ClipboardList className="h-5 w-5 text-slate-500" />
          Assumptions Audit Trail
          <span className="bg-slate-100 text-slate-700 text-[10px] px-1.5 py-0.5 rounded font-medium uppercase tracking-wider">Audit</span>
          <InfoTooltip
            text="A complete, auditable list of every assumption in your model — organized by category (Product, Ingredients, Packaging, Channels, Shipping, Overhead, Tax, Volume, Cash Flow, Subscriptions, Campaigns). Each row shows the assumption name, its current value, and the business impact it has on your model. Use this for due diligence, investor meetings, or when handing off a model to another team member."
            label="Audit Trail"
          />
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {categories.map((category) => {
            const catRows = rows.filter((r) => r.category === category);
            return (
              <div key={category}>
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
                  {category}
                  <FieldHelp
                    label={`${category} Category`}
                    meaning={`All ${category.toLowerCase()} assumptions currently configured in your model.`}
                    context={`These values directly feed into the calculator and affect ${category.toLowerCase() === "product" ? "COGS and pricing" : category.toLowerCase() === "ingredients" ? "material costs and MOQ pricing" : category.toLowerCase() === "packaging" ? "shipping weights and per-pack costs" : category.toLowerCase() === "channels" ? "revenue allocation and channel profitability" : category.toLowerCase() === "shipping" ? "fulfillment costs" : category.toLowerCase() === "overhead" ? "fixed cost allocation" : category.toLowerCase() === "tax" ? "customer-facing prices and import costs" : category.toLowerCase() === "volume" ? "total revenue and break-even analysis" : category.toLowerCase() === "cash flow" ? "liquidity timing and runway" : category.toLowerCase() === "subscriptions" ? "recurring revenue and LTV" : category.toLowerCase() === "campaigns" ? "promotional impact on margins" : category.toLowerCase() === "overrides" ? "special commission payments" : "affiliate program economics"}.`}
                  />
                </h4>
                {/* Desktop table */}
                <div className="hidden sm:block rounded-lg border overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs w-[35%]">
                          <span className="flex items-center gap-1">
                            Assumption
                            <FieldHelp
                              label="Assumption"
                              meaning="The name and description of a configurable input in your model."
                              context="Each assumption represents a business decision or external constraint. Changing any assumption triggers a full recalculation of the model."
                            />
                          </span>
                        </TableHead>
                        <TableHead className="text-xs w-[20%]">
                          <span className="flex items-center gap-1">
                            Value
                            <FieldHelp
                              label="Value"
                              meaning="The current numeric or categorical setting for this assumption."
                              context="Numeric values are shown in your selected currency. Toggleable values show ENABLED/DISabled status. Hover over formula badges (ƒ) to see how the value is derived or used in calculations."
                            />
                          </span>
                        </TableHead>
                        <TableHead className="text-xs">
                          <span className="flex items-center gap-1">
                            Impact
                            <FieldHelp
                              label="Impact"
                              meaning="How this assumption affects the overall model output."
                              context="Impact statements explain the downstream consequences of this value — which KPIs, charts, or cash flow line items it influences."
                            />
                          </span>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {catRows.map((row, i) => (
                        <TableRow key={`${category}-${i}`}>
                          <TableCell className="text-xs py-2">{row.assumption}</TableCell>
                          <TableCell className="text-xs font-medium py-2 tabular-nums">
                            <span className="flex items-center gap-1">
                              {row.value}
                              {row.formula && row.isNumeric && (
                                <FormulaBadge
                                  formula={row.formula}
                                  label={row.assumption}
                                  meaning={`How ${row.assumption.split(" — ")[0]} is calculated or used.`}
                                  context={row.impact}
                                />
                              )}
                              {row.formula && !row.isNumeric && (
                                <FieldHelp
                                  label={row.assumption}
                                  meaning={row.impact}
                                  context={row.formula}
                                />
                              )}
                            </span>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground py-2">{row.impact}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                {/* Mobile cards */}
                <div className="sm:hidden space-y-2">
                  {catRows.map((row, i) => (
                    <div
                      key={`${category}-${i}-mobile`}
                      className="rounded-lg border bg-white dark:bg-slate-950 p-3 space-y-1.5"
                    >
                      <div className="text-xs font-medium leading-snug">{row.assumption}</div>
                      <div className="flex items-center gap-1 text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                        {row.value}
                        {row.formula && row.isNumeric && (
                          <FormulaBadge
                            formula={row.formula}
                            label={row.assumption}
                            meaning={`How ${row.assumption.split(" — ")[0]} is calculated or used.`}
                            context={row.impact}
                          />
                        )}
                        {row.formula && !row.isNumeric && (
                          <FieldHelp
                            label={row.assumption}
                            meaning={row.impact}
                            context={row.formula}
                          />
                        )}
                      </div>
                      <div className="text-[11px] text-muted-foreground leading-snug">{row.impact}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
