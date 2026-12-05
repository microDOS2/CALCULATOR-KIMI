import { useState, useMemo } from "react";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRightLeft, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { InfoTooltip, FieldHelp } from "@/components/InfoTooltip";
import { FormulaTooltip } from "@/components/FormulaTooltip";
import type { Scenario, CalculationResult } from "@/types/calculator";
import { calculate } from "@/lib/calculator";
import { money3, pct } from "@/lib/calculator";

interface CompareTabProps {
  scenarios: Scenario[];
}

interface DeltaRow {
  label: string;
  a: number;
  b: number;
  format: "money" | "pct" | "num";
  suffix?: string;
  formulaA: string;
  formulaB: string;
}

function getDeltas(a: CalculationResult, b: CalculationResult): DeltaRow[] {
  return [
    {
      label: "Retail Price",
      a: a.retail.price,
      b: b.retail.price,
      format: "money",
      formulaA: `Σ(RetailPrice × MixR) / ΣPacksR = ${money3(a.retail.price)}`,
      formulaB: `Σ(RetailPrice × MixR) / ΣPacksR = ${money3(b.retail.price)}`,
    },
    {
      label: "Wholesale Price",
      a: a.wholesale.price,
      b: b.wholesale.price,
      format: "money",
      formulaA: `RetailPrice × (1 − WDisc/100) = ${money3(a.wholesale.price)}`,
      formulaB: `RetailPrice × (1 − WDisc/100) = ${money3(b.wholesale.price)}`,
    },
    {
      label: "Distributor Price",
      a: a.distributor.price,
      b: b.distributor.price,
      format: "money",
      formulaA: `WholesalePrice × (1 − DDisc/100) = ${money3(a.distributor.price)}`,
      formulaB: `WholesalePrice × (1 − DDisc/100) = ${money3(b.distributor.price)}`,
    },
    {
      label: "Blended Gross Margin",
      a: a.bgmp,
      b: b.bgmp,
      format: "pct",
      formulaA: `BlendedGP / BlendedPrice = ${money3(a.bgpp)} / ${money3(a.brev)} = ${pct(a.bgmp)}`,
      formulaB: `BlendedGP / BlendedPrice = ${money3(b.bgpp)} / ${money3(b.brev)} = ${pct(b.bgmp)}`,
    },
    {
      label: "Blended Revenue / Pack",
      a: a.brev,
      b: b.brev,
      format: "money",
      formulaA: `TotalEnabledRevenue / IncludedPacks = ${money3(a.brev)}`,
      formulaB: `TotalEnabledRevenue / IncludedPacks = ${money3(b.brev)}`,
    },
    {
      label: "Blended Gross Profit / Pack",
      a: a.bgpp,
      b: b.bgpp,
      format: "money",
      formulaA: `TotalGP / IncludedPacks = ${money3(a.bgpp)}`,
      formulaB: `TotalGP / IncludedPacks = ${money3(b.bgpp)}`,
    },
    {
      label: "Blended Op. Profit / Pack",
      a: a.bopp,
      b: b.bopp,
      format: "money",
      formulaA: `BGPP − OH/Pack − Shipping/Pack = ${money3(a.bopp)}`,
      formulaB: `BGPP − OH/Pack − Shipping/Pack = ${money3(b.bopp)}`,
    },
    {
      label: "Monthly Volume",
      a: a.totalMonthlyVolume,
      b: b.totalMonthlyVolume,
      format: "num",
      formulaA: `Σ(MonthlyVolume per SKU) = ${a.totalMonthlyVolume.toLocaleString()} packs`,
      formulaB: `Σ(MonthlyVolume per SKU) = ${b.totalMonthlyVolume.toLocaleString()} packs`,
    },
    {
      label: "Retail Gross Profit",
      a: a.retail.gp,
      b: b.retail.gp,
      format: "money",
      formulaA: `RetailPrice − COGS = ${money3(a.retail.gp)}`,
      formulaB: `RetailPrice − COGS = ${money3(b.retail.gp)}`,
    },
    {
      label: "Wholesale Gross Profit",
      a: a.wholesale.gp,
      b: b.wholesale.gp,
      format: "money",
      formulaA: `WholesalePrice − COGS = ${money3(a.wholesale.gp)}`,
      formulaB: `WholesalePrice − COGS = ${money3(b.wholesale.gp)}`,
    },
    {
      label: "Distributor Gross Profit",
      a: a.distributor.gp,
      b: b.distributor.gp,
      format: "money",
      formulaA: `DistributorPrice − COGS = ${money3(a.distributor.gp)}`,
      formulaB: `DistributorPrice − COGS = ${money3(b.distributor.gp)}`,
    },
    {
      label: "Shipping / Pack",
      a: a.shipPerPack,
      b: b.shipPerPack,
      format: "money",
      formulaA: a.useShippingRateTable ? `RateTable(TotalWeight) = ${money3(a.shipPerPack)}` : `FlatRate = ${money3(a.shipPerPack)}`,
      formulaB: b.useShippingRateTable ? `RateTable(TotalWeight) = ${money3(b.shipPerPack)}` : `FlatRate = ${money3(b.shipPerPack)}`,
    },
    {
      label: "COGS / Pack",
      a: a.cogsPerPack,
      b: b.cogsPerPack,
      format: "money",
      formulaA: `AvgIngCost + PackagingCost = ${money3(a.cogsPerPack)}`,
      formulaB: `AvgIngCost + PackagingCost = ${money3(b.cogsPerPack)}`,
    },
  ];
}

function fmt(row: DeltaRow, val: number): string {
  if (row.format === "money") return money3(val);
  if (row.format === "pct") return pct(val);
  return val.toLocaleString(undefined, { maximumFractionDigits: 0 });
}

function DeltaBadge({ a, b, label }: { a: number; b: number; label: string }) {
  const diff = b - a;
  if (Math.abs(diff) < 0.001) {
    return (
      <FormulaTooltip label={`${label} Delta`} formula={`B − A = ${money3(b)} − ${money3(a)} = 0`} meaning="No meaningful difference between scenarios.">
        <span className="inline-flex items-center text-xs text-muted-foreground cursor-help">
          <Minus className="h-3 w-3 mr-0.5" /> Same
        </span>
      </FormulaTooltip>
    );
  }
  const isBetter = diff > 0;
  const pctChange = a !== 0 ? ((diff / Math.abs(a)) * 100).toFixed(1) : "N/A";
  return (
    <FormulaTooltip
      label={`${label} Delta`}
      formula={`B − A = ${money3(b)} − ${money3(a)} = ${diff > 0 ? "+" : ""}${money3(diff)} (${pctChange}%)`}
      meaning={`Scenario B is ${isBetter ? "higher" : "lower"} than Scenario A by ${pctChange}%.`}
      context={isBetter ? "Green = improvement. Check if this metric should increase (revenue, margin) or if higher is worse (costs)." : "Red = decline. Verify whether this is intentional."}
    >
      <span className={`inline-flex items-center text-xs font-medium cursor-help ${isBetter ? "text-green-600" : "text-red-500"}`}>
        {isBetter ? <TrendingUp className="h-3 w-3 mr-0.5" /> : <TrendingDown className="h-3 w-3 mr-0.5" />}
        {diff > 0 ? "+" : ""}{fmt({ label: "", a: 0, b: 0, format: "money", formulaA: "", formulaB: "" }, diff)} ({pctChange}%)
      </span>
    </FormulaTooltip>
  );
}

export function CompareTab({ scenarios }: CompareTabProps) {
  const [scenarioAId, setScenarioAId] = useState<string>("");
  const [scenarioBId, setScenarioBId] = useState<string>("");

  const scenarioA = scenarios.find((s) => s.id === scenarioAId);
  const scenarioB = scenarios.find((s) => s.id === scenarioBId);

  const resultA = useMemo(() => {
    if (!scenarioA) return null;
    try {
      return calculate(scenarioA.inputs);
    } catch {
      return null;
    }
  }, [scenarioA]);

  const resultB = useMemo(() => {
    if (!scenarioB) return null;
    try {
      return calculate(scenarioB.inputs);
    } catch {
      return null;
    }
  }, [scenarioB]);

  const deltas = useMemo(() => {
    if (!resultA || !resultB) return [];
    return getDeltas(resultA, resultB);
  }, [resultA, resultB]);

  if (scenarios.length < 2) {
    return (
      <div className="text-center text-muted-foreground py-12">
        <ArrowRightLeft className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">Save at least 2 scenarios to compare them side-by-side.</p>
        <p className="text-xs mt-1">Configure the calculator, click Save in the header, then return here.</p>
        <p className="text-xs mt-1 text-muted-foreground">
          <InfoTooltip text="The Compare tab lets you load two saved scenarios and see 13 key metrics side-by-side with green/red delta indicators. This is the fastest way to evaluate strategic decisions." label="Compare Tab" />
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5 text-primary" />
            Side-by-Side Scenario Compare
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-4 items-start">
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                Scenario A
                <FieldHelp label="Scenario A" meaning="The baseline scenario to compare against. Select a saved snapshot from the dropdown." />
              </label>
              <Select value={scenarioAId} onValueChange={setScenarioAId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select scenario A..." />
                </SelectTrigger>
                <SelectContent>
                  {scenarios.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      <span className="font-medium">{s.label || "—"}</span>
                      {s.note && <span className="text-xs text-muted-foreground ml-2">({s.note})</span>}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-center pt-6">
              <span className="text-muted-foreground text-sm font-medium">vs</span>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                Scenario B
                <FieldHelp label="Scenario B" meaning="The alternative scenario to compare. Select a different saved snapshot to see deltas." />
              </label>
              <Select value={scenarioBId} onValueChange={setScenarioBId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select scenario B..." />
                </SelectTrigger>
                <SelectContent>
                  {scenarios.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      <span className="font-medium">{s.label || "—"}</span>
                      {s.note && <span className="text-xs text-muted-foreground ml-2">({s.note})</span>}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {deltas.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Scenario A Card */}
          <Card className="border-l-4 border-l-blue-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-blue-600">
                {scenarioA?.label || "Scenario A"}
                {scenarioA?.note && <span className="block text-xs text-muted-foreground font-normal">{scenarioA.note}</span>}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {deltas.map((row) => (
                <div key={row.label} className="flex justify-between items-center text-sm">
                  <FormulaTooltip label={row.label} formula={row.formulaA} meaning={`Scenario A value for ${row.label}`}>
                    <span className="text-muted-foreground cursor-help">{row.label}</span>
                  </FormulaTooltip>
                  <FormulaTooltip label={row.label} formula={row.formulaA} meaning={`Scenario A: ${fmt(row, row.a)}`}>
                    <span className="font-medium tabular-nums cursor-help">{fmt(row, row.a)}</span>
                  </FormulaTooltip>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Scenario B Card */}
          <Card className="border-l-4 border-l-green-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-green-600">
                {scenarioB?.label || "Scenario B"}
                {scenarioB?.note && <span className="block text-xs text-muted-foreground font-normal">{scenarioB.note}</span>}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {deltas.map((row) => (
                <div key={row.label} className="flex justify-between items-center text-sm">
                  <FormulaTooltip label={row.label} formula={row.formulaB} meaning={`Scenario B value for ${row.label}`}>
                    <span className="text-muted-foreground cursor-help">{row.label}</span>
                  </FormulaTooltip>
                  <FormulaTooltip label={row.label} formula={row.formulaB} meaning={`Scenario B: ${fmt(row, row.b)}`}>
                    <span className="font-medium tabular-nums cursor-help">{fmt(row, row.b)}</span>
                  </FormulaTooltip>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {deltas.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              Delta Analysis
              <InfoTooltip text="Differences between Scenario B and Scenario A. Green means B is higher; red means B is lower. For costs, higher is usually worse. For revenue/margin, higher is better." label="Delta Analysis" />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {deltas.map((row) => (
              <div key={row.label} className="flex justify-between items-center text-sm py-1 border-b last:border-0">
                <FormulaTooltip
                  label={row.label}
                  formula={`A: ${row.formulaA}\nB: ${row.formulaB}`}
                  meaning={`Compare ${row.label} between the two scenarios.`}
                >
                  <span className="text-muted-foreground cursor-help">{row.label}</span>
                </FormulaTooltip>
                <DeltaBadge a={row.a} b={row.b} label={row.label} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
