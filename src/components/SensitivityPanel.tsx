import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent } from "@/components/ui/card";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { TrendingUp, RotateCcw, Check } from "lucide-react";
import type { CalculatorState, CalculationResult } from "@/types/calculator";
import { money3 } from "@/lib/calculator";
import { InfoTooltip, FieldHelp } from "@/components/InfoTooltip";

interface SensitivityPanelProps {
  baseState: CalculatorState;
  baseResult: CalculationResult;
  shadowState: CalculatorState;
  shadowResult: CalculationResult | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdateSku: (id: string, patch: Partial<CalculatorState["skus"][0]>) => void;
  onUpdatePlan: (id: string, patch: Partial<CalculatorState["subscriptionPlans"][0]>) => void;
  onUpdateGlobal: (patch: Partial<CalculatorState>) => void;
  onReset: () => void;
  onApply: () => void;
}

export function SensitivityPanel({
  baseState,
  baseResult,
  shadowState,
  shadowResult,
  isOpen,
  onOpenChange,
  onUpdateSku,
  onUpdatePlan,
  onUpdateGlobal,
  onReset,
  onApply,
}: SensitivityPanelProps) {
  const firstSku = shadowState.skus[0];
  const baseFirstSku = baseState.skus[0];
  const firstPlan = shadowState.subscriptionPlans[0];
  const baseFirstPlan = baseState.subscriptionPlans[0];

  const b = baseResult;
  const s = shadowResult;

  const deltaClass = (base: number, shadow: number) => {
    const diff = shadow - base;
    if (Math.abs(diff) < 0.001) return "text-muted-foreground";
    return diff > 0 ? "text-green-600" : "text-red-500";
  };

  const deltaArrow = (base: number, shadow: number) => {
    const diff = shadow - base;
    if (Math.abs(diff) < 0.001) return "→";
    return diff > 0 ? "↑" : "↓";
  };

  const SliderRow = ({
    label,
    tooltip,
    meaning,
    formula,
    context,
    value,
    min,
    max,
    step,
    unit,
    onChange,
    format = (v: number) => String(v),
  }: {
    label: string;
    tooltip: string;
    meaning: string;
    formula: string;
    context: string;
    value: number;
    min: number;
    max: number;
    step: number;
    unit: string;
    onChange: (v: number) => void;
    format?: (v: number) => string;
  }) => (
    <div className="space-y-1.5 py-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium flex items-center gap-1">
          {label}
          <FieldHelp label={label} meaning={meaning} formula={formula} context={context} />
        </span>
        <span className="tabular-nums text-muted-foreground">{format(value)} {unit}</span>
      </div>
      <Slider value={[value]} min={min} max={max} step={step} onValueChange={(v) => onChange(v[0])} />
      <p className="text-[10px] text-muted-foreground">{tooltip}</p>
    </div>
  );

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full max-w-full sm:w-[420px] p-0">
        <SheetHeader className="p-4 pb-2">
          <SheetTitle className="text-base flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Strategy Simulator
            <InfoTooltip text="Drag sliders to explore 'what-if' scenarios. Changes here don't affect your saved model until you click Apply. Use Reset to snap back to current values." label="Strategy Simulator" />
          </SheetTitle>
          <SheetDescription className="pr-6 text-xs leading-relaxed">
            Explore what-if changes with the sliders. Your model is updated only when you select Apply; closing the panel discards unapplied changes.
          </SheetDescription>
        </SheetHeader>

        <div className="px-4 pb-4 space-y-4 overflow-y-auto max-h-[calc(100vh-120px)]">
          {/* Quick deltas */}
          {s && (
            <div className="grid grid-cols-2 gap-2">
              <Card className="bg-muted/30">
                <CardContent className="p-2.5">
                  <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                    Blended OP / Pack
                    <FieldHelp label="Blended OP / Pack" meaning="Bottom-line profit per pack after all costs." formula={`bopp = bgpp - ohPerPack - shipPerPackBlended\nBase: ${money3(b.bopp)} → Shadow: ${money3(s.bopp)}`} context="The most comprehensive profitability metric. Must be > 0 for sustainability." />
                  </div>
                  <div className="text-sm font-bold tabular-nums">
                    {money3(b.bopp)} {deltaArrow(b.bopp, s.bopp)}{" "}
                    <span className={deltaClass(b.bopp, s.bopp)}>{money3(s.bopp)}</span>
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-muted/30">
                <CardContent className="p-2.5">
                  <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                    Break-Even
                    <FieldHelp label="Break-Even Packs" meaning="Monthly packs needed to cover fixed costs." formula={`beUnitsB = fixedCosts / (bgpp - shipPerPackBlended)\nBase: ${isFinite(b.beUnitsB) ? Math.ceil(b.beUnitsB).toLocaleString() : "N/A"} → Shadow: ${isFinite(s.beUnitsB) ? Math.ceil(s.beUnitsB).toLocaleString() : "N/A"}`} context="Lower is better. N/A means negative contribution margin — losing money on every pack." />
                  </div>
                  <div className="text-sm font-bold tabular-nums">
                    {isFinite(b.beUnitsB) ? Math.ceil(b.beUnitsB).toLocaleString() : "N/A"} {deltaArrow(b.beUnitsB, s.beUnitsB)}{" "}
                    <span className={deltaClass(b.beUnitsB, s.beUnitsB)}>
                      {isFinite(s.beUnitsB) ? Math.ceil(s.beUnitsB).toLocaleString() : "N/A"}
                    </span>
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-muted/30">
                <CardContent className="p-2.5">
                  <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                    MRR
                    <FieldHelp label="MRR" meaning="Monthly Recurring Revenue from subscriptions." formula={`MRR = SUM(plan.startingSubscribers * plan.monthlyPrice)\nBase: ${money3(b.subscriptionSummary.totalMRR)} → Shadow: ${money3(s.subscriptionSummary.totalMRR)}`} context="Predictable revenue stream. Higher MRR improves business stability and valuation." />
                  </div>
                  <div className="text-sm font-bold tabular-nums">
                    {money3(b.subscriptionSummary.totalMRR)} {deltaArrow(b.subscriptionSummary.totalMRR, s.subscriptionSummary.totalMRR)}{" "}
                    <span className={deltaClass(b.subscriptionSummary.totalMRR, s.subscriptionSummary.totalMRR)}>
                      {money3(s.subscriptionSummary.totalMRR)}
                    </span>
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-muted/30">
                <CardContent className="p-2.5">
                  <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                    12-Mo Profit
                    <FieldHelp label="12-Mo Profit" meaning="Total projected subscription profit over 12 months." formula={`12-Mo Profit = SUM(plan.cumulativeProfit at month 12)\nBase: ${money3(b.subscriptionSummary.combinedAnnualProfit)} → Shadow: ${money3(s.subscriptionSummary.combinedAnnualProfit)}`} context="Annual subscription profit. Compare to total operating costs to assess if subscriptions alone can sustain the business." />
                  </div>
                  <div className="text-sm font-bold tabular-nums">
                    {money3(b.subscriptionSummary.combinedAnnualProfit)} {deltaArrow(b.subscriptionSummary.combinedAnnualProfit, s.subscriptionSummary.combinedAnnualProfit)}{" "}
                    <span className={deltaClass(b.subscriptionSummary.combinedAnnualProfit, s.subscriptionSummary.combinedAnnualProfit)}>
                      {money3(s.subscriptionSummary.combinedAnnualProfit)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Sliders */}
          <div className="space-y-1">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              Pricing
              <FieldHelp label="Pricing Section" meaning="Adjust prices and discounts to model revenue and margin scenarios." formula="Retail price cascades to wholesale and distributor via discount tiers." context="Pricing is the most powerful lever. Small changes affect all downstream calculations." />
            </h4>
            {firstSku && (
              <SliderRow
                label="Retail Price"
                tooltip="The consumer-facing price for one pack. Adjusting this ripples through wholesale and distributor pricing via your discount tiers."
                meaning="Anchor price for all channel pricing."
                formula={`retailPrice → wholesale = retail*(1-wDisc), distributor = wholesale*(1-dDisc)\nCurrent: $${firstSku.retailPrice.toFixed(2)}`}
                context="Most impactful lever. Test elasticity by observing MRR and margin changes."
                value={firstSku.retailPrice}
                min={1}
                max={(baseFirstSku?.retailPrice ?? firstSku.retailPrice) * 3}
                step={0.5}
                unit="$"
                onChange={(v) => onUpdateSku(firstSku.id, { retailPrice: v })}
                format={(v) => `$${v.toFixed(2)}`}
              />
            )}
            <SliderRow
              label="Wholesale Discount"
              tooltip="The percentage discount off retail price that retailers pay. Higher discount = lower wholesale price = lower margin but potentially higher volume."
              meaning="Discount retailers receive off retail."
              formula={`wholesalePrice = retailPrice * (1 - wDisc/100)\nCurrent: ${shadowState.wDisc.toFixed(0)}%`}
              context="Typical: 30-50%. Must leave wholesale GP > 0."
              value={shadowState.wDisc}
              min={0}
              max={80}
              step={1}
              unit="%"
              onChange={(v) => onUpdateGlobal({ wDisc: v })}
              format={(v) => `${v.toFixed(0)}%`}
            />
            <SliderRow
              label="Distributor Discount"
              tooltip="The additional percentage discount off wholesale price that distributors pay. This is the deepest discount tier in your channel cascade."
              meaning="Additional discount distributors receive off wholesale."
              formula={`distributorPrice = wholesalePrice * (1 - dDisc/100)\nCurrent: ${shadowState.dDisc.toFixed(0)}%`}
              context="Typical: 10-25%. Deepest tier. Must leave distributor GP > 0."
              value={shadowState.dDisc}
              min={0}
              max={50}
              step={1}
              unit="%"
              onChange={(v) => onUpdateGlobal({ dDisc: v })}
              format={(v) => `${v.toFixed(0)}%`}
            />
          </div>

          <div className="space-y-1">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              Volume
              <FieldHelp label="Volume Section" meaning="Adjust units per pack and monthly volume to model scale economics." formula="Volume affects overhead allocation and break-even." context="Higher volume spreads fixed costs. Test demand scenarios." />
            </h4>
            {firstSku && (
              <SliderRow
                label="Units / Pack"
                tooltip="How many units (e.g., pills, items) go into each retail pack. More units = lower packaging cost per unit but higher pack price."
                meaning="Number of units per retail pack."
                formula={`packagingCost = SUM(layer.costPerUnit * (unitsPerPack / layer.unitsPerLayer))\nCurrent: ${firstSku.unitsPerPack} units`}
                context="More units = lower cost per unit but higher pack price. Test customer willingness to pay."
                value={firstSku.unitsPerPack}
                min={1}
                max={(baseFirstSku?.unitsPerPack ?? firstSku.unitsPerPack) * 4}
                step={1}
                unit="units"
                onChange={(v) => onUpdateSku(firstSku.id, { unitsPerPack: Math.max(1, Math.round(v)) })}
              />
            )}
            {shadowState.monthlyVolumes[0] && (
              <SliderRow
                label="Monthly Volume"
                tooltip="Forecast monthly sales volume. Higher volume spreads fixed overhead across more units, lowering per-pack overhead cost."
                meaning="Forecast monthly pack sales."
                formula={`ohPerPack = ohTotal / includedMonthlyVolume\nCurrent: ${shadowState.monthlyVolumes[0].qty.toLocaleString()} packs/mo`}
                context="Higher volume lowers per-pack overhead. Must be > 0 for meaningful allocation."
                value={shadowState.monthlyVolumes[0].qty}
                min={0}
                max={(baseState.monthlyVolumes[0]?.qty ?? shadowState.monthlyVolumes[0].qty) * 5}
                step={100}
                unit="packs"
                onChange={(v) => {
                  const skuId = shadowState.monthlyVolumes[0].skuId;
                  onUpdateGlobal({
                    monthlyVolumes: shadowState.monthlyVolumes.map((m) =>
                      m.skuId === skuId ? { ...m, qty: Math.max(0, Math.round(v)) } : m
                    ),
                  });
                }}
              />
            )}
          </div>

          <div className="space-y-1">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              Shipping
              <FieldHelp label="Shipping Section" meaning="Adjust per-channel shipping costs to model logistics scenarios." formula="Shipping is a direct per-pack cost that reduces operating profit." context="Lower shipping improves margins. Test carrier rate changes or bulk freight options." />
            </h4>
            <SliderRow
              label="Retail Shipping / Pack"
              tooltip="Cost to ship one pack to a retail customer. Directly reduces retail operating profit."
              meaning="D2C shipping cost per pack."
              formula={`shipPerPack = includeShip ? (useRateTable ? rateTable(weight) : shippingPerPack) : 0\nCurrent: $${shadowState.shippingPerPack.toFixed(2)}`}
              context="Typical: $3-8. Can use weight-based rate table."
              value={shadowState.shippingPerPack}
              min={0}
              max={Math.max(20, shadowState.shippingPerPack * 4)}
              step={0.5}
              unit="$"
              onChange={(v) => onUpdateGlobal({ shippingPerPack: v })}
              format={(v) => `$${v.toFixed(2)}`}
            />
            <SliderRow
              label="Wholesale Shipping / Pack"
              tooltip="Cost to ship one pack to a wholesale customer (pallet/freight). Directly reduces wholesale operating profit."
              meaning="B2B shipping cost per pack."
              formula={`shippingPerPackW = includeShip ? state.shippingPerPackW : 0\nCurrent: $${shadowState.shippingPerPackW.toFixed(2)}`}
              context="Typical: $1-4 via freight/pallet."
              value={shadowState.shippingPerPackW}
              min={0}
              max={Math.max(20, shadowState.shippingPerPackW * 4)}
              step={0.5}
              unit="$"
              onChange={(v) => onUpdateGlobal({ shippingPerPackW: v })}
              format={(v) => `$${v.toFixed(2)}`}
            />
            <SliderRow
              label="Distributor Shipping / Pack"
              tooltip="Cost to ship one pack to a distributor (pallet/freight). Directly reduces distributor operating profit."
              meaning="Bulk freight shipping cost per pack."
              formula={`shippingPerPackD = includeShip ? state.shippingPerPackD : 0\nCurrent: $${shadowState.shippingPerPackD.toFixed(2)}`}
              context="Typical: $0.50-3 via full-truckload."
              value={shadowState.shippingPerPackD}
              min={0}
              max={Math.max(20, shadowState.shippingPerPackD * 4)}
              step={0.5}
              unit="$"
              onChange={(v) => onUpdateGlobal({ shippingPerPackD: v })}
              format={(v) => `$${v.toFixed(2)}`}
            />
          </div>

          {firstPlan && (
            <div className="space-y-1">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                Subscriptions
                <FieldHelp label="Subscriptions Section" meaning="Adjust subscription pricing and growth parameters." formula="MRR = subscribers * price. Growth and churn compound monthly." context="Subscriptions provide predictable revenue. Test pricing and retention scenarios." />
              </h4>
              <SliderRow
                label="Monthly Price"
                tooltip="What subscribers pay per month. Higher price = more MRR per subscriber but may reduce conversion and increase churn."
                meaning="Subscriber monthly payment."
                formula={`MRR = startingSubscribers * monthlyPrice\nCurrent: $${firstPlan.monthlyPrice.toFixed(2)}/mo`}
                context="Higher = more MRR but may hurt conversion. Test against target market willingness to pay."
                value={firstPlan.monthlyPrice}
                min={5}
                max={(baseFirstPlan?.monthlyPrice ?? firstPlan.monthlyPrice) * 3}
                step={1}
                unit="$"
                onChange={(v) => onUpdatePlan(firstPlan.id, { monthlyPrice: v })}
                format={(v) => `$${v.toFixed(2)}`}
              />
              <SliderRow
                label="Growth Rate"
                tooltip="Percentage of existing subscribers that bring in new subscribers each month. Compounds over time. Set to 0 for flat projections."
                meaning="Monthly subscriber growth rate."
                formula={`newSubs = currentSubs * (growthRate/100)\nCompounds monthly. Current: ${firstPlan.monthlyGrowthRate.toFixed(1)}%/mo`}
                context="5-15%/mo is strong for physical products. >20% may be unsustainable."
                value={firstPlan.monthlyGrowthRate}
                min={0}
                max={50}
                step={0.5}
                unit="%/mo"
                onChange={(v) => onUpdatePlan(firstPlan.id, { monthlyGrowthRate: v })}
                format={(v) => `${v.toFixed(1)}%`}
              />
              <SliderRow
                label="Churn Rate"
                tooltip="Percentage of subscribers who cancel each month. Lower is better. Physical product subscriptions typically see 6-10% monthly churn."
                meaning="Monthly subscriber cancellation rate."
                formula={`churned = currentSubs * (churnRate/100)\nCurrent: ${firstPlan.monthlyChurnRate.toFixed(1)}%/mo`}
                context="6-10% is typical for physical products. <5% is excellent. >15% signals issues."
                value={firstPlan.monthlyChurnRate}
                min={0}
                max={30}
                step={0.5}
                unit="%/mo"
                onChange={(v) => onUpdatePlan(firstPlan.id, { monthlyChurnRate: v })}
                format={(v) => `${v.toFixed(1)}%`}
              />
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <Button size="sm" variant="outline" className="flex-1 gap-1" onClick={onReset}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </Button>
            <Button size="sm" variant="default" className="flex-1 gap-1" onClick={() => { onApply(); onOpenChange(false); }}>
              <Check className="h-3.5 w-3.5" /> Apply
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
