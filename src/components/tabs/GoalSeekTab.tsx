import { useState, useMemo, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Crosshair, AlertCircle, CheckCircle2 } from "lucide-react";
import type { CalculatorState, SKU, Ingredient, MoqTier, PackagingLayer, MonthlyVolume } from "@/types/calculator";
import { calculate } from "@/lib/calculator";
import { money3, pct } from "@/lib/calculator";
import { goalSeek, type GoalSeekResult } from "@/lib/goalSeek";
import { InfoTooltip, FieldHelp } from "@/components/InfoTooltip";
import { FormulaTooltip, FormulaBadge } from "@/components/FormulaTooltip";

interface GoalSeekTabProps {
  state: CalculatorState;
}

type TargetMetric = "totalGP" | "bgmp" | "brev" | "cogsPerPack" | "totalMonthlyVolume";
type AdjustableInput = "retailPrice" | "wDisc" | "dDisc" | "ingredientCost" | "packagingCost" | "shippingPerPack" | "volume";

function getMetricValue(result: ReturnType<typeof calculate>, metric: TargetMetric): number {
  switch (metric) {
    case "totalGP": return result.retail.gp + result.wholesale.gp + result.distributor.gp;
    case "bgmp": return result.bgmp;
    case "brev": return result.brev;
    case "cogsPerPack": return result.cogsPerPack;
    case "totalMonthlyVolume": return result.totalMonthlyVolume;
    default: return 0;
  }
}

function metricLabel(metric: TargetMetric): string {
  switch (metric) {
    case "totalGP": return "Total Gross Profit / Pack";
    case "bgmp": return "Blended Gross Margin %";
    case "brev": return "Blended Revenue / Pack";
    case "cogsPerPack": return "COGS / Pack";
    case "totalMonthlyVolume": return "Monthly Volume";
  }
}

function metricFormula(metric: TargetMetric): string {
  switch (metric) {
    case "totalGP": return "totalGP = retail.gp + wholesale.gp + distributor.gp\n  = avgPrice - cogsPerPack (per channel, blended by volume)";
    case "bgmp": return "bgmp = bgpp / brev\n  = blended gross profit per pack / blended revenue per pack";
    case "brev": return "brev = totalRevenue / includedPacks\n  = blended average revenue per pack across active channels";
    case "cogsPerPack": return "cogsPerPack = avgIngCostPerPack + totalPackagingCostPerPack\n  = ingredient cost + packaging cost per pack";
    case "totalMonthlyVolume": return "totalMonthlyVolume = SUM(sku.qty for all skus)\n  = forecast monthly pack sales";
  }
}

function metricContext(metric: TargetMetric): string {
  switch (metric) {
    case "totalGP": return "Higher is better. Must be > 0 for business viability. Target: $10-50 for consumer goods.";
    case "bgmp": return "Healthy range: 30-50%. <15% = low margin. >50% = strong pricing power. Negative = losing money before overhead.";
    case "brev": return "This is the blended average price per pack, NOT the dollar break-even point. Compare to your target selling price.";
    case "cogsPerPack": return "Must be < lowest channel price. Target <50% of retail price. Driven by ingredients, packaging, and units per pack.";
    case "totalMonthlyVolume": return "Higher volume spreads fixed costs. >1000/mo = viable small business. Must be > 0 for overhead allocation.";
  }
}

function inputLabel(input: AdjustableInput): string {
  switch (input) {
    case "retailPrice": return "Retail Price";
    case "wDisc": return "Wholesale Discount %";
    case "dDisc": return "Distributor Discount %";
    case "ingredientCost": return "Ingredient Cost";
    case "packagingCost": return "Packaging Cost";
    case "shippingPerPack": return "Shipping Cost / Pack";
    case "volume": return "Monthly Volume";
  }
}

function inputFormula(input: AdjustableInput): string {
  switch (input) {
    case "retailPrice": return "Updates: retail.price, wholesale.price (retail*(1-wDisc)), distributor.price (wholesale*(1-dDisc)), revenue, GP, margin, break-even for all channels.";
    case "wDisc": return "Updates: wholesale.price = retail*(1-wDisc), distributor.price = wholesale*(1-dDisc), wholesale GP, blended metrics. Range: 0-99%.";
    case "dDisc": return "Updates: distributor.price = wholesale*(1-dDisc), distributor GP, blended metrics. Range: 0-99%.";
    case "ingredientCost": return "Multiplier applied to all ingredient costPerMg (including MOQ tiers). Updates: cogsPerPack, all channel GPs, margins, break-even. Range: 0.1x-5x.";
    case "packagingCost": return "Multiplier applied to all packaging layer costPerUnit. Updates: cogsPerPack, all channel GPs, margins, break-even. Range: 0.1x-5x.";
    case "shippingPerPack": return "Updates: retail shipPerPack, operating profit, break-even. Range: 0-current*5.";
    case "volume": return "Updates: totalMonthlyVolume, overhead per pack, break-even analysis, cash flow. Range: 1-current*10.";
  }
}

function inputContext(input: AdjustableInput): string {
  switch (input) {
    case "retailPrice": return "The most powerful lever — affects all downstream pricing. Small increases ripple through wholesale and distributor tiers. Be mindful of price elasticity.";
    case "wDisc": return "Higher discount = lower wholesale margin but may unlock volume. Typical wholesale discounts: 30-50% off retail.";
    case "dDisc": return "Additional discount on top of wholesale. Typical: 10-25% off wholesale. Deepest tier in your pricing cascade.";
    case "ingredientCost": return "Use multipliers to model supplier negotiations or raw material price changes. 0.5x = half cost (great supplier deal), 2.0x = double cost (supply shortage).";
    case "packagingCost": return "Use multipliers to model packaging changes. Eco-friendly packaging may cost 1.2-1.5x. Simplified packaging may cost 0.7-0.9x.";
    case "shippingPerPack": return "Model carrier rate changes, zone adjustments, or bulk shipping deals. Retail shipping is typically $3-8.";
    case "volume": return "Model demand scenarios. Higher volume improves per-unit overhead but requires more working capital.";
  }
}

function formatMetricValue(metric: TargetMetric, value: number): string {
  if (metric === "bgmp") return pct(value);
  if (metric === "totalMonthlyVolume") return Math.round(value).toLocaleString();
  return money3(value);
}

function cloneState(s: CalculatorState): CalculatorState {
  return JSON.parse(JSON.stringify(s));
}

function setInputValue(s: CalculatorState, input: AdjustableInput, value: number): CalculatorState {
  const state = cloneState(s);
  switch (input) {
    case "retailPrice":
      state.skus = state.skus.map((sku: SKU) => ({ ...sku, retailPrice: value }));
      break;
    case "wDisc":
      state.wDisc = Math.max(0, Math.min(99, value));
      break;
    case "dDisc":
      state.dDisc = Math.max(0, Math.min(99, value));
      break;
    case "ingredientCost":
      state.ingredients = state.ingredients.map((ing: Ingredient) => ({
        ...ing,
        costPerMg: ing.costPerMg * value,
        moqTiers: ing.moqTiers.map((t: MoqTier) => ({ ...t, costPerMg: t.costPerMg * value })),
      }));
      break;
    case "packagingCost":
      state.skus = state.skus.map((sku: SKU) => ({
        ...sku,
        packaging: sku.packaging.map((p: PackagingLayer) => ({ ...p, costPerUnit: p.costPerUnit * value })),
      }));
      break;
    case "shippingPerPack":
      state.shippingPerPack = Math.max(0, value);
      break;
    case "volume":
      state.monthlyVolumes = state.monthlyVolumes.map((m: MonthlyVolume) => ({ ...m, qty: Math.max(1, Math.round(value)) }));
      break;
  }
  return state;
}

function getCurrentInputValue(state: CalculatorState, input: AdjustableInput): number {
  switch (input) {
    case "retailPrice": return state.skus[0]?.retailPrice ?? 0;
    case "wDisc": return state.wDisc;
    case "dDisc": return state.dDisc;
    case "ingredientCost": return 1; // multiplier
    case "packagingCost": return 1; // multiplier
    case "shippingPerPack": return state.shippingPerPack;
    case "volume": return state.monthlyVolumes[0]?.qty ?? 0;
  }
}

function getInputBounds(input: AdjustableInput, current: number): [number, number] {
  switch (input) {
    case "retailPrice": return [current * 0.1, current * 5];
    case "wDisc": return [0, 99];
    case "dDisc": return [0, 99];
    case "ingredientCost": return [0.1, 5]; // multiplier range
    case "packagingCost": return [0.1, 5]; // multiplier range
    case "shippingPerPack": return [0, current * 5];
    case "volume": return [1, current * 10];
  }
}

export function GoalSeekTab({ state }: GoalSeekTabProps) {
  const [targetMetric, setTargetMetric] = useState<TargetMetric>("totalGP");
  const [targetValue, setTargetValue] = useState("");
  const [adjustableInput, setAdjustableInput] = useState<AdjustableInput>("retailPrice");
  const [result, setResult] = useState<GoalSeekResult | null>(null);
  const [error, setError] = useState("");

  const baseResult = useMemo(() => calculate(state), [state]);
  const baseMetric = useMemo(() => getMetricValue(baseResult, targetMetric), [baseResult, targetMetric]);

  const runSolver = useCallback(() => {
    setError("");
    setResult(null);

    const target = parseFloat(targetValue);
    if (isNaN(target)) {
      setError("Please enter a valid target value.");
      return;
    }

    const currentInput = getCurrentInputValue(state, adjustableInput);
    const [min, max] = getInputBounds(adjustableInput, currentInput);
    const isMultiplier = adjustableInput === "ingredientCost" || adjustableInput === "packagingCost";

    const evaluate = (input: number): number => {
      const testState = setInputValue(
        state,
        adjustableInput,
        isMultiplier ? input / currentInput : input
      );
      const testResult = calculate(testState);
      return getMetricValue(testResult, targetMetric);
    };

    const solverResult = goalSeek({
      low: min,
      high: max,
      target,
      evaluate,
      tolerance: 0.001,
      maxIterations: 30,
    });

    if (solverResult.status === 'invalid_target') {
      setError(solverResult.message);
      return;
    }

    setResult(solverResult);
  }, [state, targetMetric, targetValue, adjustableInput]);

  const isMultiplier = adjustableInput === "ingredientCost" || adjustableInput === "packagingCost";

  const isSuccess = result?.status === 'success';
  const isWarning = result?.status === 'unreachable' || result?.status === 'constant';

  return (
    <div className="space-y-6">
      <Card className="border-l-4 border-l-violet-400 bg-gradient-to-br from-violet-100 via-violet-50 to-white dark:from-violet-900/30 dark:via-violet-950/20 dark:to-transparent shadow-lg">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Crosshair className="h-5 w-5 text-violet-500" />
            Goal Seek / Target Finder
            <span className="bg-violet-100 text-violet-700 text-[10px] px-1.5 py-0.5 rounded font-medium uppercase tracking-wider">Power Tool</span>
            <InfoTooltip
              text="Work backward from a target. Select what you want to achieve (e.g., '$50 gross profit per pack'), pick which input to adjust (e.g., 'Retail Price'), and the solver finds the exact value that hits your target. Uses 30-iteration direction-aware binary search for precision."
              label="Goal Seek"
            />
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Target Metric */}
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground flex items-center gap-1">
              Target Metric
              <FieldHelp
                label="Target Metric"
                meaning="The business outcome you want the solver to achieve. Choose a metric that is directly affected by your selected input."
                formula={metricFormula(targetMetric)}
                context={metricContext(targetMetric)}
              />
            </Label>
            <Select value={targetMetric} onValueChange={(v) => setTargetMetric(v as TargetMetric)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="totalGP">
                  <span className="flex items-center gap-1">
                    Total Gross Profit / Pack
                    <FormulaBadge formula={metricFormula("totalGP")} label="Total Gross Profit / Pack" meaning="Blended gross profit across all active channels." context={metricContext("totalGP")} />
                  </span>
                </SelectItem>
                <SelectItem value="bgmp">
                  <span className="flex items-center gap-1">
                    Blended Gross Margin %
                    <FormulaBadge formula={metricFormula("bgmp")} label="Blended Gross Margin %" meaning="Weighted average gross margin percentage." context={metricContext("bgmp")} />
                  </span>
                </SelectItem>
                <SelectItem value="brev">
                  <span className="flex items-center gap-1">
                    Blended Revenue / Pack
                    <FormulaBadge formula={metricFormula("brev")} label="Blended Revenue / Pack" meaning="Blended average revenue per pack." context={metricContext("brev")} />
                  </span>
                </SelectItem>
                <SelectItem value="cogsPerPack">
                  <span className="flex items-center gap-1">
                    COGS / Pack
                    <FormulaBadge formula={metricFormula("cogsPerPack")} label="COGS / Pack" meaning="Direct production cost per pack." context={metricContext("cogsPerPack")} />
                  </span>
                </SelectItem>
                <SelectItem value="totalMonthlyVolume">
                  <span className="flex items-center gap-1">
                    Monthly Volume
                    <FormulaBadge formula={metricFormula("totalMonthlyVolume")} label="Monthly Volume" meaning="Forecast monthly pack sales." context={metricContext("totalMonthlyVolume")} />
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              Current:
              <FormulaTooltip
                label={`Current ${metricLabel(targetMetric)}`}
                formula={metricFormula(targetMetric)}
                context={`Base value before any solver adjustments. ${metricContext(targetMetric)}`}
              >
                <strong className="cursor-help underline decoration-dotted">{formatMetricValue(targetMetric, baseMetric)}</strong>
              </FormulaTooltip>
            </p>
          </div>

          {/* Target Value */}
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground flex items-center gap-1">
              Target Value
              <FieldHelp
                label="Target Value"
                meaning="The exact numerical value you want the target metric to equal. The solver will search for the input that produces this output."
                formula={`Solver evaluates: evaluate(input) → targetMetricValue\nSearches between [low, high] using direction-aware binary search\nTolerance: 0.001, Max iterations: 30`}
                context={`Use the same units as the metric: dollars for profit/COGS, decimal for margin (e.g., 0.50 = 50%), whole number for volume. Current value is ${formatMetricValue(targetMetric, baseMetric)}.`}
              />
            </Label>
            <Input
              type="number"
              step="0.01"
              placeholder={`e.g., ${targetMetric === "bgmp" ? "0.50" : "50"}`}
              value={targetValue}
              onChange={(e) => setTargetValue(e.target.value)}
            />
          </div>

          {/* Adjustable Input */}
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground flex items-center gap-1">
              Adjust This Input
              <FieldHelp
                label="Adjustable Input"
                meaning="The business lever the solver will modify to hit your target. The solver searches within realistic bounds around the current value."
                formula={inputFormula(adjustableInput)}
                context={inputContext(adjustableInput)}
              />
            </Label>
            <Select value={adjustableInput} onValueChange={(v) => setAdjustableInput(v as AdjustableInput)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="retailPrice">
                  <span className="flex items-center gap-1">
                    Retail Price
                    <FormulaBadge formula={inputFormula("retailPrice")} label="Retail Price" meaning="Consumer-facing price per pack." context={inputContext("retailPrice")} />
                  </span>
                </SelectItem>
                <SelectItem value="wDisc">
                  <span className="flex items-center gap-1">
                    Wholesale Discount %
                    <FormulaBadge formula={inputFormula("wDisc")} label="Wholesale Discount %" meaning="Discount off retail for retailers." context={inputContext("wDisc")} />
                  </span>
                </SelectItem>
                <SelectItem value="dDisc">
                  <span className="flex items-center gap-1">
                    Distributor Discount %
                    <FormulaBadge formula={inputFormula("dDisc")} label="Distributor Discount %" meaning="Additional discount off wholesale for distributors." context={inputContext("dDisc")} />
                  </span>
                </SelectItem>
                <SelectItem value="ingredientCost">
                  <span className="flex items-center gap-1">
                    Ingredient Cost (multiplier)
                    <FormulaBadge formula={inputFormula("ingredientCost")} label="Ingredient Cost" meaning="Multiplier on all ingredient costs." context={inputContext("ingredientCost")} />
                  </span>
                </SelectItem>
                <SelectItem value="packagingCost">
                  <span className="flex items-center gap-1">
                    Packaging Cost (multiplier)
                    <FormulaBadge formula={inputFormula("packagingCost")} label="Packaging Cost" meaning="Multiplier on all packaging costs." context={inputContext("packagingCost")} />
                  </span>
                </SelectItem>
                <SelectItem value="shippingPerPack">
                  <span className="flex items-center gap-1">
                    Shipping Cost / Pack
                    <FormulaBadge formula={inputFormula("shippingPerPack")} label="Shipping Cost / Pack" meaning="Cost to ship one pack to retail customer." context={inputContext("shippingPerPack")} />
                  </span>
                </SelectItem>
                <SelectItem value="volume">
                  <span className="flex items-center gap-1">
                    Monthly Volume
                    <FormulaBadge formula={inputFormula("volume")} label="Monthly Volume" meaning="Forecast monthly sales volume." context={inputContext("volume")} />
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
            {isMultiplier && (
              <p className="text-xs text-muted-foreground">
                Solver uses a cost multiplier (1.0 = current cost, 0.5 = half cost, 2.0 = double cost).
              </p>
            )}
          </div>

          <Button onClick={runSolver} className="w-full" disabled={!targetValue}>
            <Crosshair className="h-4 w-4 mr-1" /> Find Solution
          </Button>
        </CardContent>
      </Card>

      {/* Error / Warning */}
      {(error || isWarning) && (
        <Card className="border-amber-200" role="status" aria-live="polite">
          <CardContent className="p-4 flex items-center gap-2 text-sm text-amber-700">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>
              {error || (result?.message ?? '')}
              {result && result.status !== 'invalid_target' && (
                <>
                  {' '}Closest achieved: {formatMetricValue(targetMetric, result.achieved)} at {isMultiplier ? `${result.value.toFixed(2)}x` : (adjustableInput === "volume" ? Math.round(result.value).toLocaleString() : money3(result.value))}.
                </>
              )}
            </span>
          </CardContent>
        </Card>
      )}

      {/* Success Result */}
      {isSuccess && result && (
        <Card className="border-green-200" role="status" aria-live="polite">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-2 text-green-700">
              <CheckCircle2 className="h-5 w-5" />
              <span className="font-medium">Solution Found</span>
              <FieldHelp
                label="Solver Result"
                meaning="The direction-aware binary search found an input value that achieves the target metric within tolerance."
                formula={`Direction: ${result.direction}\nIterations: ${result.iterations}\nTolerance: ${result.tolerance}\nLow bound: ${isMultiplier ? result.low.toFixed(2) + "x" : money3(result.low)} → ${formatMetricValue(targetMetric, result.lowAchieved)}\nHigh bound: ${isMultiplier ? result.high.toFixed(2) + "x" : money3(result.high)} → ${formatMetricValue(targetMetric, result.highAchieved)}`}
                context="The solver evaluates both endpoints to determine direction (increasing/decreasing), then bisects. If the target is outside the achievable range, it returns the closest possible value."
              />
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  Required {inputLabel(adjustableInput)}
                  <FormulaBadge
                    formula={inputFormula(adjustableInput)}
                    label={inputLabel(adjustableInput)}
                    meaning={`The exact ${inputLabel(adjustableInput)} needed to hit the target.`}
                    context={inputContext(adjustableInput)}
                  />
                </p>
                <FormulaTooltip
                  label={`Required ${inputLabel(adjustableInput)}`}
                  formula={inputFormula(adjustableInput)}
                  context={`This is the exact ${inputLabel(adjustableInput)} that achieves your target. ${inputContext(adjustableInput)}`}
                >
                  <p className="text-lg font-bold cursor-help">
                    {isMultiplier ? `${result.value.toFixed(2)}x` : (adjustableInput === "volume" ? Math.round(result.value).toLocaleString() : money3(result.value))}
                  </p>
                </FormulaTooltip>
              </div>
              <div>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  Achieved {metricLabel(targetMetric)}
                  <FormulaBadge
                    formula={metricFormula(targetMetric)}
                    label={metricLabel(targetMetric)}
                    meaning="The metric value actually achieved at the solved input."
                    context={metricContext(targetMetric)}
                  />
                </p>
                <FormulaTooltip
                  label={`Achieved ${metricLabel(targetMetric)}`}
                  formula={metricFormula(targetMetric)}
                  context={`Target was ${formatMetricValue(targetMetric, parseFloat(targetValue) || 0)}. Difference: ${formatMetricValue(targetMetric, result.achieved - (parseFloat(targetValue) || 0))}. ${metricContext(targetMetric)}`}
                >
                  <p className="text-lg font-bold cursor-help">{formatMetricValue(targetMetric, result.achieved)}</p>
                </FormulaTooltip>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Target was {formatMetricValue(targetMetric, parseFloat(targetValue) || 0)}. Difference: {formatMetricValue(targetMetric, result.achieved - (parseFloat(targetValue) || 0))}.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
