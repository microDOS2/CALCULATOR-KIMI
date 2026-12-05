import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { InfoTooltip, FieldHelp } from "@/components/InfoTooltip";
import { FormulaTooltip } from "@/components/FormulaTooltip";
import type { CalculatorState } from "@/types/calculator";
import { calculate } from "@/lib/calculator";
import { money3 } from "@/lib/calculator";

interface TornadoChartProps {
  state: CalculatorState;
}

interface TornadoRow {
  name: string;
  low: number;   // profit delta from -10%
  high: number;  // profit delta from +10%
}

function cloneState(s: CalculatorState): CalculatorState {
  return JSON.parse(JSON.stringify(s));
}

function totalGP(result: ReturnType<typeof calculate>): number {
  return result.retail.gp + result.wholesale.gp + result.distributor.gp;
}

function computeTornado(state: CalculatorState): TornadoRow[] {
  const baseResult = calculate(state);
  const baseGP = totalGP(baseResult);

  const rows: TornadoRow[] = [];

  // Retail Price (per SKU)
  {
    const up = cloneState(state); up.skus = up.skus.map((s) => ({ ...s, retailPrice: s.retailPrice * 1.1 }));
    const down = cloneState(state); down.skus = down.skus.map((s) => ({ ...s, retailPrice: s.retailPrice / 1.1 }));
    rows.push({ name: "Retail Price", low: totalGP(calculate(down)) - baseGP, high: totalGP(calculate(up)) - baseGP });
  }

  // Wholesale Discount
  {
    const up = cloneState(state); up.wDisc = Math.min(99, up.wDisc * 1.1);
    const down = cloneState(state); down.wDisc = Math.max(0, down.wDisc / 1.1);
    rows.push({ name: "Wholesale Disc", low: totalGP(calculate(down)) - baseGP, high: totalGP(calculate(up)) - baseGP });
  }

  // Distributor Discount
  {
    const up = cloneState(state); up.dDisc = Math.min(99, up.dDisc * 1.1);
    const down = cloneState(state); down.dDisc = Math.max(0, down.dDisc / 1.1);
    rows.push({ name: "Distributor Disc", low: totalGP(calculate(down)) - baseGP, high: totalGP(calculate(up)) - baseGP });
  }

  // Ingredient Cost
  {
    const up = cloneState(state);
    up.ingredients = up.ingredients.map((ing) => ({ ...ing, costPerMg: ing.costPerMg * 1.1, moqTiers: ing.moqTiers.map((t) => ({ ...t, costPerMg: t.costPerMg * 1.1 })) }));
    const down = cloneState(state);
    down.ingredients = down.ingredients.map((ing) => ({ ...ing, costPerMg: ing.costPerMg / 1.1, moqTiers: ing.moqTiers.map((t) => ({ ...t, costPerMg: t.costPerMg / 1.1 })) }));
    rows.push({ name: "Ingredient Cost", low: totalGP(calculate(down)) - baseGP, high: totalGP(calculate(up)) - baseGP });
  }

  // Packaging Cost
  {
    const up = cloneState(state);
    up.skus = up.skus.map((sku) => ({ ...sku, packaging: sku.packaging.map((p) => ({ ...p, costPerUnit: p.costPerUnit * 1.1 })) }));
    const down = cloneState(state);
    down.skus = down.skus.map((sku) => ({ ...sku, packaging: sku.packaging.map((p) => ({ ...p, costPerUnit: p.costPerUnit / 1.1 })) }));
    rows.push({ name: "Packaging Cost", low: totalGP(calculate(down)) - baseGP, high: totalGP(calculate(up)) - baseGP });
  }

  // Shipping Cost
  {
    const up = cloneState(state); up.shippingPerPack *= 1.1;
    const down = cloneState(state); down.shippingPerPack /= 1.1;
    rows.push({ name: "Shipping Cost", low: totalGP(calculate(down)) - baseGP, high: totalGP(calculate(up)) - baseGP });
  }

  // Overhead
  {
    const up = cloneState(state);
    up.overhead = up.overhead.map((o) => ({ ...o, cost: o.cost * 1.1 }));
    const down = cloneState(state);
    down.overhead = down.overhead.map((o) => ({ ...o, cost: o.cost / 1.1 }));
    rows.push({ name: "Overhead", low: totalGP(calculate(down)) - baseGP, high: totalGP(calculate(up)) - baseGP });
  }

  // Volume
  {
    const up = cloneState(state); up.monthlyVolumes = up.monthlyVolumes.map((m) => ({ ...m, qty: Math.round(m.qty * 1.1) }));
    const down = cloneState(state); down.monthlyVolumes = down.monthlyVolumes.map((m) => ({ ...m, qty: Math.round(m.qty / 1.1) }));
    rows.push({ name: "Volume", low: totalGP(calculate(down)) - baseGP, high: totalGP(calculate(up)) - baseGP });
  }

  // Sort by max absolute impact
  return rows.sort((a, b) => {
    const maxA = Math.max(Math.abs(a.low), Math.abs(a.high));
    const maxB = Math.max(Math.abs(b.low), Math.abs(b.high));
    return maxB - maxA;
  });
}

const tornadoRowHelp: Record<string, { meaning: string; formula: string; context: string }> = {
  "Retail Price": {
    meaning: "Sensitivity of total gross profit to ±10% changes in retail price.",
    formula: "+10%: retailPrice * 1.1 → recalculate all channels\n-10%: retailPrice / 1.1 → recalculate all channels\nDelta = totalGP(varied) - totalGP(base)",
    context: "Usually the highest-impact lever. Increasing retail price improves all channel margins (cascades through discount tiers). Reducing price hurts all channels. Focus here first for margin improvement.",
  },
  "Wholesale Disc": {
    meaning: "Sensitivity of total gross profit to ±10% changes in wholesale discount percentage.",
    formula: "+10%: wDisc * 1.1 (capped at 99%) → lower wholesale price\n-10%: wDisc / 1.1 → higher wholesale price\nDelta = totalGP(varied) - totalGP(base)",
    context: "Higher wholesale discount = lower wholesale price = lower wholesale GP. Also reduces distributor price (cascade). If impact is large, your wholesale business is significant — negotiate discounts carefully.",
  },
  "Distributor Disc": {
    meaning: "Sensitivity of total gross profit to ±10% changes in distributor discount percentage.",
    formula: "+10%: dDisc * 1.1 (capped at 99%) → lower distributor price\n-10%: dDisc / 1.1 → higher distributor price\nDelta = totalGP(varied) - totalGP(base)",
    context: "Affects only the distributor channel. If impact is small, distributor volume is low or margin is already thin. If large, distributor pricing is critical to overall profitability.",
  },
  "Ingredient Cost": {
    meaning: "Sensitivity of total gross profit to ±10% changes in ingredient costs (all ingredients, including MOQ tiers).",
    formula: "+10%: costPerMg * 1.1 for all ingredients and tiers\n-10%: costPerMg / 1.1 for all ingredients and tiers\nDelta = totalGP(varied) - totalGP(base)",
    context: "Affects COGS for all channels. If this bar is long, ingredient costs dominate your economics. Focus on supplier negotiations, MOQ tier optimization, or formula reformulation.",
  },
  "Packaging Cost": {
    meaning: "Sensitivity of total gross profit to ±10% changes in packaging layer costs.",
    formula: "+10%: costPerUnit * 1.1 for all packaging layers\n-10%: costPerUnit / 1.1 for all packaging layers\nDelta = totalGP(varied) - totalGP(base)",
    context: "If impact is large, packaging is a major cost driver. Consider simplifying layers, reducing material costs, or negotiating with packaging suppliers.",
  },
  "Shipping Cost": {
    meaning: "Sensitivity of total gross profit to ±10% changes in retail shipping cost per pack.",
    formula: "+10%: shippingPerPack * 1.1\n-10%: shippingPerPack / 1.1\nDelta = totalGP(varied) - totalGP(base)",
    context: "Affects only retail channel directly (B2B shipping is separate). If impact is large, your retail volume is significant. Explore bulk shipping rates, zone optimization, or lighter packaging.",
  },
  "Overhead": {
    meaning: "Sensitivity of total gross profit to ±10% changes in overhead costs.",
    formula: "+10%: overhead.cost * 1.1 for all overhead items\n-10%: overhead.cost / 1.1 for all overhead items\nDelta = totalGP(varied) - totalGP(base)",
    context: "Note: Overhead does NOT affect gross profit directly (GP = revenue - COGS). This row shows zero impact because overhead is subtracted after GP. The tornado uses GP, not operating profit, for consistency.",
  },
  "Volume": {
    meaning: "Sensitivity of total gross profit to ±10% changes in monthly volume.",
    formula: "+10%: monthlyVolumes.qty * 1.1 (rounded)\n-10%: monthlyVolumes.qty / 1.1 (rounded)\nDelta = totalGP(varied) - totalGP(base)",
    context: "Note: Volume does NOT affect per-pack gross profit directly. This row shows zero impact because GP is calculated per-pack. Volume affects total profit (GP * volume), overhead allocation, and break-even.",
  },
};

function DivergingBar({ label, low, high, maxAbs }: { label: string; low: number; high: number; maxAbs: number }) {
  const lowPct = Math.abs(low) / maxAbs * 100;
  const highPct = Math.abs(high) / maxAbs * 100;
  const help = tornadoRowHelp[label];

  return (
    <div className="grid grid-cols-[100px_1fr_1fr] gap-2 items-center text-xs">
      <span className="text-muted-foreground truncate flex items-center gap-0.5" title={label}>
        {label}
        {help && <FieldHelp label={label} meaning={help.meaning} formula={help.formula} context={help.context} />}
      </span>
      <div className="flex items-center justify-end gap-1">
        <FormulaTooltip
          label={`${label} -10% Impact`}
          meaning={`Profit change when ${label} decreases by 10%.`}
          formula={`${label} / 1.1 → recalculate totalGP\nDelta = ${money3(low)}`}
          context={low > 0 ? "Decreasing this input improves profit — this input is a cost driver." : "Decreasing this input hurts profit — this input drives revenue or margin."}
        >
          <span className="tabular-nums text-red-600 w-14 text-right cursor-help underline decoration-dotted">{money3(low)}</span>
        </FormulaTooltip>
        <div className="h-5 bg-red-500 rounded-sm min-w-[2px]" style={{ width: `${lowPct}%` }} />
      </div>
      <div className="flex items-center gap-1">
        <div className="h-5 bg-green-500 rounded-sm min-w-[2px]" style={{ width: `${highPct}%` }} />
        <FormulaTooltip
          label={`${label} +10% Impact`}
          meaning={`Profit change when ${label} increases by 10%.`}
          formula={`${label} * 1.1 → recalculate totalGP\nDelta = ${money3(high)}`}
          context={high > 0 ? "Increasing this input improves profit — this input drives revenue or margin." : "Increasing this input hurts profit — this input is a cost driver."}
        >
          <span className="tabular-nums text-green-600 w-14 cursor-help underline decoration-dotted">{money3(high)}</span>
        </FormulaTooltip>
      </div>
    </div>
  );
}

export function TornadoChart({ state }: TornadoChartProps) {
  const data = useMemo(() => computeTornado(state), [state]);
  const maxAbs = useMemo(() => Math.max(...data.flatMap((r) => [Math.abs(r.low), Math.abs(r.high)])), [data]);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          Sensitivity Tornado Chart
          <InfoTooltip
            text="Shows how each input affects total gross profit per pack when changed by ±10%. Inputs are sorted by impact — longest bars are your highest-leverage targets. Red values mean profit decreased. Green values mean profit increased. Focus on the top 3 bars for the biggest improvement opportunities."
            label="Tornado Chart"
          />
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Change in gross profit per pack from ±10% input variation. Sorted by impact.
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Header */}
        <div className="grid grid-cols-[100px_1fr_1fr] gap-2 text-xs text-muted-foreground border-b pb-1">
          <span className="flex items-center gap-1">
            Input
            <FieldHelp label="Input Column" meaning="The business input being varied by ±10%." formula="Each input is increased and decreased by 10% independently while all others are held constant." context="Inputs are sorted by maximum absolute impact. The top inputs are your highest-leverage optimization targets." />
          </span>
          <span className="text-right pr-2 flex items-center justify-end gap-1">
            -10% Impact
            <FieldHelp label="-10% Impact" meaning="Change in total gross profit when the input is decreased by 10%." formula="Delta = totalGP(input / 1.1) - totalGP(base)" context="Red = profit decrease. Green = profit increase. The direction reveals whether the input is a cost (decreasing helps) or revenue driver (decreasing hurts)." />
          </span>
          <span className="flex items-center gap-1">
            +10% Impact
            <FieldHelp label="+10% Impact" meaning="Change in total gross profit when the input is increased by 10%." formula="Delta = totalGP(input * 1.1) - totalGP(base)" context="Green = profit increase. Red = profit decrease. The direction reveals whether the input is a revenue driver (increasing helps) or cost (increasing hurts)." />
          </span>
        </div>

        {data.map((row) => (
          <DivergingBar key={row.name} label={row.name} low={row.low} high={row.high} maxAbs={maxAbs} />
        ))}

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 pt-2 text-xs text-muted-foreground border-t">
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-sm bg-red-500 inline-block" /> = Profit decrease
            <FieldHelp label="Red Bar" meaning="Red indicates that the corresponding change reduced total gross profit." formula="Red when delta < 0" context="For cost inputs (ingredients, shipping), increasing them creates red bars. For revenue inputs (price), decreasing them creates red bars." />
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-sm bg-green-500 inline-block" /> = Profit increase
            <FieldHelp label="Green Bar" meaning="Green indicates that the corresponding change increased total gross profit." formula="Green when delta > 0" context="For revenue inputs (price), increasing them creates green bars. For cost inputs, decreasing them creates green bars." />
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
