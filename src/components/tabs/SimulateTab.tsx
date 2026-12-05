import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RotateCcw, Check, TrendingUp, ArrowUp, ArrowDown, Minus } from "lucide-react";
import type { CalculatorState, CalculationResult } from "@/types/calculator";
import { money3, pct } from "@/lib/calculator";
import { InfoTooltip, FieldHelp } from "@/components/InfoTooltip";
import { FormulaTooltip } from "@/components/FormulaTooltip";

interface SimulateTabProps {
  baseState: CalculatorState;
  baseResult: CalculationResult;
  shadowState: CalculatorState;
  shadowResult: CalculationResult | null;
  onUpdateSku: (id: string, patch: Partial<CalculatorState["skus"][0]>) => void;
  onUpdatePlan: (id: string, patch: Partial<CalculatorState["subscriptionPlans"][0]>) => void;
  onUpdateGlobal: (patch: Partial<CalculatorState>) => void;
  onReset: () => void;
  onApply: () => void;
}

export function SimulateTab({
  baseState,
  baseResult,
  shadowState,
  shadowResult,
  onUpdateSku,
  onUpdatePlan,
  onUpdateGlobal,
  onReset,
  onApply,
}: SimulateTabProps) {
  const activeSku = shadowState.skus[0];
  const baseActiveSku = baseState.skus[0];

  const b = baseResult;
  const s = shadowResult;

  const formatDelta = (base: number, shadow: number, unit: string): { text: string; pctText: string; color: string; Icon: React.ElementType } => {
    const diff = shadow - base;
    const isUp = diff > 0.001;
    const isDown = diff < -0.001;
    const Icon = isUp ? ArrowUp : isDown ? ArrowDown : Minus;
    const color = isUp ? "text-green-600" : isDown ? "text-red-500" : "text-muted-foreground";

    const diffIsFinite = Number.isFinite(diff);
    const canCalculatePercentage = Number.isFinite(base) && base !== 0 && diffIsFinite;
    const pctText = canCalculatePercentage
      ? `(${isUp ? "+" : isDown ? "−" : ""}${((diff / Math.abs(base)) * 100).toFixed(1)}%)`
      : "(N/A)";

    let text = "N/A";
    if (diffIsFinite) {
      if (unit === "$") {
        text = money3(Math.abs(diff));
      } else if (unit === "%") {
        text = `${Math.abs(diff).toFixed(1)}%`;
      } else {
        text = Math.abs(diff).toFixed(1);
      }
    }

    return { text, pctText, color, Icon };
  };

  const DeltaCard = ({
    label,
    base,
    shadow,
    unit,
    formula,
    meaning,
    context,
    dataCalcKey,
  }: {
    label: string;
    base: number;
    shadow: number;
    unit: string;
    formula: string;
    meaning: string;
    context: string;
    dataCalcKey?: string;
  }) => {
    const { text, pctText, color, Icon } = formatDelta(base, shadow, unit);

    const shadowValue = unit === "$"
      ? money3(shadow)
      : unit === "%"
      ? pct(shadow / 100)
      : isFinite(shadow)
      ? Math.ceil(shadow).toLocaleString()
      : "—";

    return (
      <FormulaTooltip label={label} formula={formula} meaning={meaning} context={context}>
        <Card className="cursor-help">
          <CardContent className="p-3">
            <div className="text-xs text-muted-foreground flex items-center gap-1">
              {label}
              <FieldHelp label={label} meaning={meaning} formula={formula} context={context} />
            </div>
            <div className="text-lg font-bold tabular-nums" data-calc-key={dataCalcKey}>{shadowValue}</div>
            <div className={`text-xs flex items-center gap-0.5 ${color}`}>
              <Icon className="h-3 w-3" />
              {text} {pctText}
            </div>
          </CardContent>
        </Card>
      </FormulaTooltip>
    );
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
        <Badge variant="outline" className="text-xs h-5 px-1.5 tabular-nums">
          {format(value)} {unit}
        </Badge>
      </div>
      <Slider value={[value]} min={min} max={max} step={step} onValueChange={(v) => onChange(v[0])} />
      <p className="text-[10px] text-muted-foreground">{tooltip}</p>
    </div>
  );

  if (!s) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-muted-foreground">
          <TrendingUp className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
          <p className="text-sm">Loading simulation data...</p>
          <p className="text-xs mt-1">Click the Simulate button in the header or wait a moment.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with actions */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">Strategy Simulator</h2>
          <InfoTooltip text="Explore 'what-if' scenarios by adjusting key business levers. All sliders start from your current model values. Results update instantly. Click Apply to commit changes back to your model." label="Strategy Simulator" />
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={onReset}>
            <RotateCcw className="h-4 w-4 mr-1" /> Reset
          </Button>
          <Button size="sm" onClick={onApply}>
            <Check className="h-4 w-4 mr-1" /> Apply to Model
          </Button>
        </div>
      </div>

      {/* Big Results Dashboard */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <DeltaCard label="Revenue / Pack" base={b.brev} shadow={s.brev} unit="$"
          formula={`brev = totalRevenue / includedPacks\nBase: ${money3(b.brev)} → Shadow: ${money3(s.brev)}`}
          meaning="Blended average revenue per pack across all active channels."
          context="Higher effective price per pack. Must exceed COGS for viability. Driven by retail price and discount tiers."
          dataCalcKey="sim-revenue-per-pack" />
        <DeltaCard label="Gross Profit / Pack" base={b.bgpp} shadow={s.bgpp} unit="$"
          formula={`bgpp = totalGP / includedPacks\nBase: ${money3(b.bgpp)} → Shadow: ${money3(s.bgpp)}`}
          meaning="Blended gross profit per pack after direct COGS."
          context="Must be > 0. Healthy range: $10-50 for consumer goods. Driven by pricing, ingredient costs, and packaging."
          dataCalcKey="sim-gross-profit-per-pack" />
        <DeltaCard label="Gross Margin" base={b.bgmp * 100} shadow={s.bgmp * 100} unit="%"
          formula={`bgmp = bgpp / brev\nBase: ${pct(b.bgmp)} → Shadow: ${pct(s.bgmp)}`}
          meaning="Percentage of revenue remaining after direct COGS."
          context="Healthy: 30-50%. <15% = low margin needing volume. >50% = strong pricing power."
          dataCalcKey="sim-gross-margin" />
        <DeltaCard label="Operating Profit / Pack" base={b.bopp} shadow={s.bopp} unit="$"
          formula={`bopp = bgpp - ohPerPack - shipPerPackBlended\nBase: ${money3(b.bopp)} → Shadow: ${money3(s.bopp)}`}
          meaning="Bottom-line profit per pack after overhead and shipping."
          context="The true per-pack profitability. Must be > 0 for sustainable business. Driven by all cost and pricing levers."
          dataCalcKey="sim-operating-profit-per-pack" />
        <DeltaCard label="Break-Even Packs" base={b.beUnitsB} shadow={s.beUnitsB} unit=""
          formula={`beUnitsB = fixedCosts / (bgpp - shipPerPackBlended)\nBase: ${isFinite(b.beUnitsB) ? Math.ceil(b.beUnitsB).toLocaleString() : "N/A"} → Shadow: ${isFinite(s.beUnitsB) ? Math.ceil(s.beUnitsB).toLocaleString() : "N/A"}`}
          meaning="Monthly packs needed to cover fixed costs."
          context="Lower is better. 'N/A' = losing money on every pack (negative contribution). Must be < realistic monthly volume."
          dataCalcKey="sim-break-even-packs" />
        <DeltaCard label="Operating Margin" base={b.bomp * 100} shadow={s.bomp * 100} unit="%"
          formula={`bomp = bopp / brev\nBase: ${pct(b.bomp)} → Shadow: ${pct(s.bomp)}`}
          meaning="Percentage of revenue remaining after all variable costs."
          context="Healthy: 10-30%. Negative = business loses money at current scale. Most comprehensive profitability metric."
          dataCalcKey="sim-operating-margin" />
        <DeltaCard label="Retail Margin" base={b.retail.om * 100} shadow={s.retail.om * 100} unit="%"
          formula={`retail.om = (retail.gp - ohPerPackR - shipPerPackR) / retail.price\nBase: ${pct(b.retail.om)} → Shadow: ${pct(s.retail.om)}`}
          meaning="Retail channel operating margin after overhead and shipping."
          context="Direct-to-consumer should have highest margin (20-50%). If negative, review retail price or shipping costs."
          dataCalcKey="sim-retail-margin" />
        <DeltaCard label="Wholesale Margin" base={b.wholesale.om * 100} shadow={s.wholesale.om * 100} unit="%"
          formula={`wholesale.om = (wholesale.gp - ohPerPackW - shipPerPackW) / wholesale.price\nBase: ${pct(b.wholesale.om)} → Shadow: ${pct(s.wholesale.om)}`}
          meaning="Wholesale channel operating margin after overhead and shipping."
          context="Typically 10-30%. Lower than retail due to discount. Must be positive for channel viability."
          dataCalcKey="sim-wholesale-margin" />
        <DeltaCard label="Distributor Margin" base={b.distributor.om * 100} shadow={s.distributor.om * 100} unit="%"
          formula={`distributor.om = (distributor.gp - ohPerPackD - shipPerPackD) / distributor.price\nBase: ${pct(b.distributor.om)} → Shadow: ${pct(s.distributor.om)}`}
          meaning="Distributor channel operating margin after overhead and shipping."
          context="Typically 5-20%. Thinnest margin but highest volume potential. If negative, distributor channel is unviable."
          dataCalcKey="sim-distributor-margin" />
        <DeltaCard label="MRR" base={b.subscriptionSummary.totalMRR} shadow={s.subscriptionSummary.totalMRR} unit="$"
          formula={`MRR = SUM(plan.startingSubscribers * plan.monthlyPrice)\nBase: ${money3(b.subscriptionSummary.totalMRR)} → Shadow: ${money3(s.subscriptionSummary.totalMRR)}`}
          meaning="Monthly Recurring Revenue from all active subscription plans."
          context="Predictable, high-quality revenue. Healthy MRR reduces dependence on one-time sales. Driven by subscriber count and pricing."
          dataCalcKey="sim-mrr" />
        <DeltaCard label="ARR" base={b.subscriptionSummary.totalARR} shadow={s.subscriptionSummary.totalARR} unit="$"
          formula={`ARR = MRR * 12\nBase: ${money3(b.subscriptionSummary.totalARR)} → Shadow: ${money3(s.subscriptionSummary.totalARR)}`}
          meaning="Annual Recurring Revenue — MRR annualized."
          context="Key metric for valuation and investor discussions. SaaS-like businesses target 5-10x revenue multiples."
          dataCalcKey="sim-arr" />
        <DeltaCard label="12-Mo Profit" base={b.subscriptionSummary.combinedAnnualProfit} shadow={s.subscriptionSummary.combinedAnnualProfit} unit="$"
          formula={`12-Mo Profit = SUM(plan.cumulativeProfit at month 12)\nBase: ${money3(b.subscriptionSummary.combinedAnnualProfit)} → Shadow: ${money3(s.subscriptionSummary.combinedAnnualProfit)}`}
          meaning="Total projected profit from subscriptions over 12 months after COGS."
          context="Subscription profit excluding one-time sales. Compare to your annual operating costs to assess subscription viability."
          dataCalcKey="sim-12mo-profit" />
      </div>

      {/* Sliders */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pricing Column */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-1">
              Pricing Levers
              <FieldHelp label="Pricing Levers" meaning="Adjust prices and discount tiers to model revenue and margin scenarios." formula="All pricing changes cascade through channel price calculations." context="Retail price is the anchor — wholesale and distributor prices derive from it via discount percentages." />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            {activeSku && (
              <>
                <SliderRow
                  label="Retail Price"
                  tooltip="Consumer-facing price per pack. Ripples through wholesale and distributor pricing via your discount tiers."
                  meaning="The anchor price for all channel pricing. Changes cascade to wholesale (retail*(1-wDisc)) and distributor (wholesale*(1-dDisc))."
                  formula={`retailPrice → wholesalePrice = retailPrice * (1 - wDisc/100)\n  → distributorPrice = wholesalePrice * (1 - dDisc/100)\nCurrent: $${activeSku.retailPrice.toFixed(2)}`}
                  context="Most powerful lever. Small increases improve all channel margins. Consider price elasticity — too high may reduce volume."
                  value={activeSku.retailPrice}
                  min={1}
                  max={(baseActiveSku?.retailPrice ?? activeSku.retailPrice) * 3}
                  step={0.5}
                  unit="$"
                  onChange={(v) => onUpdateSku(activeSku.id, { retailPrice: v })}
                  format={(v) => `$${v.toFixed(2)}`}
                />
                <SliderRow
                  label="Units / Pack"
                  tooltip="Units per pack affects packaging cost per unit and total pack economics."
                  meaning="Number of units (pills, items) in each retail pack. Affects packaging cost and total pack COGS."
                  formula={`packagingCost = SUM(layer.costPerUnit * (unitsPerPack / layer.unitsPerLayer))\nMore units = higher pack price but lower cost per unit`}
                  context="More units improves per-unit economics but increases pack price. Test customer willingness to pay for larger packs."
                  value={activeSku.unitsPerPack}
                  min={1}
                  max={(baseActiveSku?.unitsPerPack ?? activeSku.unitsPerPack) * 4}
                  step={1}
                  unit="units"
                  onChange={(v) => onUpdateSku(activeSku.id, { unitsPerPack: Math.max(1, Math.round(v)) })}
                />
              </>
            )}
            <SliderRow
              label="Wholesale Discount"
              tooltip="Discount off retail for retailers. Higher = lower margin but potential volume."
              meaning="Percentage discount retailers receive off the retail price."
              formula={`wholesalePrice = retailPrice * (1 - wDisc/100)\nCurrent: ${shadowState.wDisc.toFixed(0)}%`}
              context="Typical range: 30-50% for wholesale. Higher discounts may unlock volume but erode per-unit margin. Must leave wholesale GP > 0."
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
              tooltip="Additional discount off wholesale for distributors. Deepest tier in cascade."
              meaning="Additional percentage discount distributors receive off the wholesale price."
              formula={`distributorPrice = wholesalePrice * (1 - dDisc/100)\nCurrent: ${shadowState.dDisc.toFixed(0)}%`}
              context="Typical range: 10-25% off wholesale. Deepest discount tier. Must leave distributor GP > 0 for viability."
              value={shadowState.dDisc}
              min={0}
              max={50}
              step={1}
              unit="%"
              onChange={(v) => onUpdateGlobal({ dDisc: v })}
              format={(v) => `${v.toFixed(0)}%`}
            />
          </CardContent>
        </Card>

        {/* Volume Column */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-1">
              Volume Levers
              <FieldHelp label="Volume Levers" meaning="Adjust sales volume and shipping costs to model scale economics." formula="Volume affects overhead allocation, break-even, and cash flow. Shipping affects per-pack operating profit." context="Higher volume spreads fixed costs. Lower shipping improves margins. Test realistic scenarios for your market." />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            {shadowState.monthlyVolumes.map((mv) => {
              const sku = shadowState.skus.find((s) => s.id === mv.skuId);
              return (
                <SliderRow
                  key={mv.skuId}
                  label={`${sku?.name ?? "SKU"} Monthly Volume`}
                  tooltip="Forecast monthly sales. Higher volume spreads fixed overhead across more units."
                  meaning="Forecast monthly pack sales for this SKU. Used for overhead allocation and break-even analysis."
                  formula={`ohPerPack = ohTotal / includedMonthlyVolume\nCurrent: ${mv.qty.toLocaleString()} packs/mo`}
                  context="Higher volume lowers per-pack overhead (economies of scale). Must be > 0 for meaningful overhead allocation. Test demand scenarios."
                  value={mv.qty}
                  min={0}
                  max={(baseState.monthlyVolumes.find((bm) => bm.skuId === mv.skuId)?.qty ?? mv.qty) * 5}
                  step={100}
                  unit="packs"
                  onChange={(v) => {
                    onUpdateGlobal({
                      monthlyVolumes: shadowState.monthlyVolumes.map((m) =>
                        m.skuId === mv.skuId ? { ...m, qty: Math.max(0, Math.round(v)) } : m
                      ),
                    });
                  }}
                />
              );
            })}
            <SliderRow
              label="Retail Shipping / Pack"
              tooltip="Cost to ship one pack to a retail customer. Directly reduces retail operating profit."
              meaning="Shipping cost per pack for direct-to-consumer sales."
              formula={`shipPerPack = includeShip ? (useRateTable ? rateTable(weight) : shippingPerPack) : 0\nCurrent: $${shadowState.shippingPerPack.toFixed(2)}`}
              context="Typical: $3-8 for D2C. Can use rate table based on pack weight. Lower via bulk rates, zone optimization, or lighter packaging."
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
              meaning="Shipping cost per pack for wholesale/B2B sales."
              formula={`shippingPerPackW = includeShip ? state.shippingPerPackW : 0\nCurrent: $${shadowState.shippingPerPackW.toFixed(2)}`}
              context="Typical: $1-4 via freight/pallet. Lower than D2C due to bulk. Set in Shipping tab."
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
              meaning="Shipping cost per pack for distributor sales."
              formula={`shippingPerPackD = includeShip ? state.shippingPerPackD : 0\nCurrent: $${shadowState.shippingPerPackD.toFixed(2)}`}
              context="Typical: $0.50-3 via full-truckload. Lowest per-unit shipping cost. Set in Shipping tab."
              value={shadowState.shippingPerPackD}
              min={0}
              max={Math.max(20, shadowState.shippingPerPackD * 4)}
              step={0.5}
              unit="$"
              onChange={(v) => onUpdateGlobal({ shippingPerPackD: v })}
              format={(v) => `$${v.toFixed(2)}`}
            />
          </CardContent>
        </Card>

        {/* Subscription Column */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-1">
              Subscription Levers
              <FieldHelp label="Subscription Levers" meaning="Adjust subscription pricing, subscriber count, growth, and churn to model recurring revenue." formula="MRR = subscribers * monthlyPrice. Growth and churn compound monthly." context="Subscriptions provide predictable revenue. Higher growth + lower churn = exponential value. Test pricing elasticity." />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            {shadowState.subscriptionPlans.map((plan) => (
              <div key={plan.id} className="space-y-1">
                <div className="text-xs font-medium text-muted-foreground pt-1">{plan.name}</div>
                <SliderRow
                  label="Monthly Price"
                  tooltip="Subscriber monthly payment. Higher = more MRR but may hurt conversion."
                  meaning="What each subscriber pays per month."
                  formula={`MRR = startingSubscribers * monthlyPrice\nCurrent: $${plan.monthlyPrice.toFixed(2)}/mo`}
                  context="Higher price = more MRR per subscriber but may reduce signups and increase churn. Test price points against target market."
                  value={plan.monthlyPrice}
                  min={5}
                  max={(baseState.subscriptionPlans.find((bp) => bp.id === plan.id)?.monthlyPrice ?? plan.monthlyPrice) * 3}
                  step={1}
                  unit="$"
                  onChange={(v) => onUpdatePlan(plan.id, { monthlyPrice: v })}
                  format={(v) => `$${v.toFixed(2)}`}
                />
                <SliderRow
                  label="Starting Subscribers"
                  tooltip="Initial subscriber count. The foundation all growth and churn is applied to."
                  meaning="Current subscriber base at month 0."
                  formula={`endingSubs = startingSubs * (1 + growthRate - churnRate)^months\nCurrent: ${plan.startingSubscribers.toLocaleString()} subs`}
                  context="The base all projections build on. Realistic starting point is critical. Overestimating leads to unrealistic projections."
                  value={plan.startingSubscribers}
                  min={0}
                  max={(baseState.subscriptionPlans.find((bp) => bp.id === plan.id)?.startingSubscribers ?? plan.startingSubscribers) * 5}
                  step={10}
                  unit="subs"
                  onChange={(v) => onUpdatePlan(plan.id, { startingSubscribers: Math.max(0, Math.round(v)) })}
                />
                <SliderRow
                  label="Growth Rate"
                  tooltip="New subscribers per month as % of existing base. Compounds. Set to 0 for flat."
                  meaning="Monthly subscriber growth as a percentage of the existing base."
                  formula={`newSubs = currentSubs * (growthRate/100)\nCompounds monthly. Current: ${plan.monthlyGrowthRate.toFixed(1)}%/mo`}
                  context="Organic growth + marketing. 5-15%/mo is strong for physical products. >20% may be unsustainable. Set to 0 for flat projections."
                  value={plan.monthlyGrowthRate}
                  min={0}
                  max={50}
                  step={0.5}
                  unit="%/mo"
                  onChange={(v) => onUpdatePlan(plan.id, { monthlyGrowthRate: v })}
                  format={(v) => `${v.toFixed(1)}%`}
                />
                <SliderRow
                  label="Churn Rate"
                  tooltip="Subscribers cancelling per month as % of existing base. Lower is better."
                  meaning="Monthly subscriber cancellations as a percentage of the existing base."
                  formula={`churned = currentSubs * (churnRate/100)\nCurrent: ${plan.monthlyChurnRate.toFixed(1)}%/mo`}
                  context="Physical product subscriptions typically see 6-10% monthly churn. <5% is excellent. >15% signals product-market fit issues."
                  value={plan.monthlyChurnRate}
                  min={0}
                  max={30}
                  step={0.5}
                  unit="%/mo"
                  onChange={(v) => onUpdatePlan(plan.id, { monthlyChurnRate: v })}
                  format={(v) => `${v.toFixed(1)}%`}
                />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
