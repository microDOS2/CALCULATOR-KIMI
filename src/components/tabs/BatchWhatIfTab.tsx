import { useState, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Table2 } from "lucide-react";
import { InfoTooltip, FieldHelp } from "@/components/InfoTooltip";
import { FormulaTooltip, FormulaBadge } from "@/components/FormulaTooltip";
import type { CalculatorState, SKU, Ingredient, MoqTier } from "@/types/calculator";
import { calculate } from "@/lib/calculator";
import { money3, pct } from "@/lib/calculator";

interface BatchWhatIfTabProps {
  state: CalculatorState;
}

type WhatIfInput = "retailPrice" | "wDisc" | "dDisc" | "ingredientCost" | "shippingPerPack";

function cloneState(s: CalculatorState): CalculatorState {
  return JSON.parse(JSON.stringify(s));
}

function inputLabel(inp: WhatIfInput): string {
  switch (inp) {
    case "retailPrice": return "Retail Price ($)";
    case "wDisc": return "Wholesale Discount (%)";
    case "dDisc": return "Distributor Discount (%)";
    case "ingredientCost": return "Ingredient Cost (multiplier)";
    case "shippingPerPack": return "Shipping Cost ($)";
  }
}

function inputFormula(inp: WhatIfInput): string {
  switch (inp) {
    case "retailPrice": return "Updates all channel prices: retail, wholesale=retail*(1-wDisc), distributor=wholesale*(1-dDisc). Affects revenue, GP, margin, break-even.";
    case "wDisc": return "Updates wholesale and distributor prices. Affects wholesale GP, blended margin, break-even. Range: 0-99%.";
    case "dDisc": return "Updates distributor price only. Affects distributor GP, blended margin. Range: 0-99%.";
    case "ingredientCost": return "Multiplier on all ingredient costPerMg (including MOQ tiers). Affects COGS, all channel GPs, margins, break-even. Range: tested values.";
    case "shippingPerPack": return "Updates retail shipping cost. Affects retail operating profit, break-even, blended OP.";
  }
}

function inputContext(inp: WhatIfInput): string {
  switch (inp) {
    case "retailPrice": return "The most impactful lever. Small changes ripple through all channels. Test a range around your current price to find the optimal margin/volume tradeoff.";
    case "wDisc": return "Test different wholesale discount tiers. Higher discount may unlock volume but erodes margin.";
    case "dDisc": return "Test distributor discount scenarios. Deeper discounts for larger commitments.";
    case "ingredientCost": return "Model supplier scenarios: current cost, negotiated reduction, or price increase risk.";
    case "shippingPerPack": return "Model carrier rate changes, zone expansion, or bulk shipping negotiations.";
  }
}

function columnHelp(column: string): { meaning: string; formula: string; context: string } {
  switch (column) {
    case "totalGP": return {
      meaning: "Total gross profit per pack across all active channels, blended by volume mix.",
      formula: "totalGP = retail.gp + wholesale.gp + distributor.gp\n  = (avgPrice - cogsPerPack) per channel, volume-weighted",
      context: "Higher is better. Compare across rows to find the input value that maximizes gross profit. The sweet spot may not be the highest price (volume tradeoff).",
    };
    case "bgmp": return {
      meaning: "Blended gross margin percentage — what portion of each revenue dollar remains after direct COGS.",
      formula: "bgmp = bgpp / brev\n  = blended GP per pack / blended revenue per pack",
      context: "Healthy: 30-50%. Higher margin % with adequate volume is ideal. Watch for margin % increasing while totalGP decreases (bad sign).",
    };
    case "brev": return {
      meaning: "Blended average revenue per pack across all active channels.",
      formula: "brev = totalRevenue / includedPacks",
      context: "Reflects your effective selling price. Higher brev with stable volume = more revenue. Compare to COGS to ensure adequate spread.",
    };
    case "cogs": return {
      meaning: "Cost of Goods Sold per pack — direct production cost.",
      formula: "cogsPerPack = avgIngCostPerPack + totalPackagingCostPerPack",
      context: "Lower is better. Only changes for ingredientCost and packagingCost inputs. Must be < lowest channel price for viability.",
    };
    case "bePacks": return {
      meaning: "Break-even packs — monthly units needed to cover fixed costs at the tested scenario.",
      formula: "beUnitsB = fixedCosts / contribB\n  contribB = bgpp - shipPerPackBlended\n  fixedCosts = beIncludeOverhead ? ohTotal : 0",
      context: "Lower is better (easier to break even). '∞' means contribution margin is ≤ 0 — you lose money on every pack sold. Must be < your realistic monthly volume.",
    };
    default: return { meaning: "", formula: "", context: "" };
  }
}

export function BatchWhatIfTab({ state }: BatchWhatIfTabProps) {
  const [input, setInput] = useState<WhatIfInput>("retailPrice");
  const [valuesText, setValuesText] = useState("20, 25, 30, 35, 40");

  const results = useMemo(() => {
    const values = valuesText
      .split(",")
      .map((v) => parseFloat(v.trim()))
      .filter((v) => !isNaN(v));

    return values.map((val) => {
      const testState = cloneState(state);
      switch (input) {
        case "retailPrice":
          testState.skus = testState.skus.map((s: SKU) => ({ ...s, retailPrice: val }));
          break;
        case "wDisc":
          testState.wDisc = Math.max(0, Math.min(99, val));
          break;
        case "dDisc":
          testState.dDisc = Math.max(0, Math.min(99, val));
          break;
        case "ingredientCost":
          testState.ingredients = testState.ingredients.map((ing: Ingredient) => ({
            ...ing,
            costPerMg: ing.costPerMg * val,
            moqTiers: ing.moqTiers.map((t: MoqTier) => ({ ...t, costPerMg: t.costPerMg * val })),
          }));
          break;
        case "shippingPerPack":
          testState.shippingPerPack = val;
          break;
      }

      try {
        const r = calculate(testState);
        return {
          value: val,
          totalGP: r.retail.gp + r.wholesale.gp + r.distributor.gp,
          bgmp: pct(r.bgmp),
          brev: money3(r.brev),
          cogs: money3(r.cogsPerPack),
          bePacks: isFinite(r.beUnitsB) ? Math.ceil(r.beUnitsB).toLocaleString() : "∞",
        };
      } catch {
        return { value: val, totalGP: 0, bgmp: "—", brev: "—", cogs: "—", bePacks: "—" };
      }
    });
  }, [state, input, valuesText]);

  return (
    <div className="space-y-6">
      <Card className="border-l-4 border-l-violet-400 bg-gradient-to-br from-violet-100 via-violet-50 to-white dark:from-violet-900/30 dark:via-violet-950/20 dark:to-transparent shadow-lg">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Table2 className="h-5 w-5 text-violet-500" />
            Batch "What-If" Testing
            <span className="bg-violet-100 text-violet-700 text-[10px] px-1.5 py-0.5 rounded font-medium uppercase tracking-wider">Power Tool</span>
            <InfoTooltip
              text="Test multiple values for a single input at once. Enter comma-separated values (e.g., '20, 25, 30, 35, 40' for retail price) and get a comparison table with gross profit, margin, break-even, COGS, and break-even packs for each value. This is the systematic way to find your optimal pricing or cost structure."
              label="Batch What-If"
            />
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground flex items-center gap-1">
              Input Variable
              <FieldHelp
                label="Input Variable"
                meaning="The business lever to test across multiple values. All other inputs remain constant."
                formula={inputFormula(input)}
                context={inputContext(input)}
              />
            </Label>
            <Select value={input} onValueChange={(v) => setInput(v as WhatIfInput)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="retailPrice">
                  <span className="flex items-center gap-1">
                    Retail Price ($)
                    <FormulaBadge formula={inputFormula("retailPrice")} label="Retail Price" meaning="Consumer-facing price per pack." context={inputContext("retailPrice")} />
                  </span>
                </SelectItem>
                <SelectItem value="wDisc">
                  <span className="flex items-center gap-1">
                    Wholesale Discount (%)
                    <FormulaBadge formula={inputFormula("wDisc")} label="Wholesale Discount" meaning="Discount off retail for retailers." context={inputContext("wDisc")} />
                  </span>
                </SelectItem>
                <SelectItem value="dDisc">
                  <span className="flex items-center gap-1">
                    Distributor Discount (%)
                    <FormulaBadge formula={inputFormula("dDisc")} label="Distributor Discount" meaning="Additional discount off wholesale." context={inputContext("dDisc")} />
                  </span>
                </SelectItem>
                <SelectItem value="ingredientCost">
                  <span className="flex items-center gap-1">
                    Ingredient Cost (multiplier)
                    <FormulaBadge formula={inputFormula("ingredientCost")} label="Ingredient Cost" meaning="Multiplier on all ingredient costs." context={inputContext("ingredientCost")} />
                  </span>
                </SelectItem>
                <SelectItem value="shippingPerPack">
                  <span className="flex items-center gap-1">
                    Shipping Cost ($)
                    <FormulaBadge formula={inputFormula("shippingPerPack")} label="Shipping Cost" meaning="Cost to ship one pack to retail customer." context={inputContext("shippingPerPack")} />
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground flex items-center gap-1">
              Test Values (comma-separated)
              <FieldHelp
                label="Test Values"
                meaning="The specific values to test for the selected input. Each value produces one row in the results table."
                formula={`Enter comma-separated numbers. Examples:\nRetail Price: 20, 25, 30, 35, 40\nWholesale Discount: 20, 30, 40, 50\nIngredient Cost: 0.5, 0.75, 1, 1.25, 1.5`}
                context="Test a realistic range around your current value. Too narrow misses opportunities; too wide may show unviable scenarios. The table highlights rows where totalGP improves (green) or worsens (red) versus the previous row."
              />
            </Label>
            <Input value={valuesText} onChange={(e) => setValuesText(e.target.value)} placeholder="20, 25, 30, 35, 40" />
          </div>
        </CardContent>
      </Card>

      {results.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-1">
              Results
              <FieldHelp
                label="Batch Results Table"
                meaning="Comparison of key business metrics at each tested input value."
                formula="Each row = one tested value. All metrics recalculated from scratch."
                context="Green rows = totalGP improved vs previous. Red rows = totalGP worsened. Look for the row that best balances high totalGP, healthy margin, and reasonable break-even packs."
              />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="flex items-center gap-1">
                      {inputLabel(input)}
                      <FormulaBadge formula={inputFormula(input)} label={inputLabel(input)} meaning={`The input being tested.`} context={inputContext(input)} />
                    </TableHead>
                    <TableHead className="text-right flex items-center justify-end gap-1">
                      <span className="flex items-center gap-1">
                        Total GP
                        <FormulaBadge formula={columnHelp("totalGP").formula} label="Total GP" meaning={columnHelp("totalGP").meaning} context={columnHelp("totalGP").context} />
                      </span>
                    </TableHead>
                    <TableHead className="text-right">
                      <span className="flex items-center justify-end gap-1">
                        Margin
                        <FormulaBadge formula={columnHelp("bgmp").formula} label="Margin" meaning={columnHelp("bgmp").meaning} context={columnHelp("bgmp").context} />
                      </span>
                    </TableHead>
                    <TableHead className="text-right">
                      <span className="flex items-center justify-end gap-1">
                        Break-Even Rev
                        <FormulaBadge formula={columnHelp("brev").formula} label="Break-Even Rev" meaning={columnHelp("brev").meaning} context={columnHelp("brev").context} />
                      </span>
                    </TableHead>
                    <TableHead className="text-right">
                      <span className="flex items-center justify-end gap-1">
                        COGS
                        <FormulaBadge formula={columnHelp("cogs").formula} label="COGS" meaning={columnHelp("cogs").meaning} context={columnHelp("cogs").context} />
                      </span>
                    </TableHead>
                    <TableHead className="text-right">
                      <span className="flex items-center justify-end gap-1">
                        BE Packs
                        <FormulaBadge formula={columnHelp("bePacks").formula} label="BE Packs" meaning={columnHelp("bePacks").meaning} context={columnHelp("bePacks").context} />
                      </span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {results.map((r, i) => (
                    <TableRow key={i} className={i === 0 ? "" : results[i].totalGP > results[i - 1].totalGP ? "bg-green-50/50" : results[i].totalGP < results[i - 1].totalGP ? "bg-red-50/50" : ""}>
                      <TableCell className="font-medium">
                        {input === "ingredientCost" ? `${r.value}x` : input === "wDisc" || input === "dDisc" ? `${r.value}%` : money3(r.value)}
                      </TableCell>
                      <TableCell className="text-right">
                        <FormulaTooltip label="Total GP" formula={columnHelp("totalGP").formula} context={`At ${inputLabel(input)}=${r.value}: Total GP = ${money3(r.totalGP)}`}>
                          <span className="cursor-help underline decoration-dotted">{money3(r.totalGP)}</span>
                        </FormulaTooltip>
                      </TableCell>
                      <TableCell className="text-right">
                        <FormulaTooltip label="Margin" formula={columnHelp("bgmp").formula} context={`At ${inputLabel(input)}=${r.value}: Blended margin = ${r.bgmp}`}>
                          <span className="cursor-help underline decoration-dotted">{r.bgmp}</span>
                        </FormulaTooltip>
                      </TableCell>
                      <TableCell className="text-right">
                        <FormulaTooltip label="Break-Even Rev" formula={columnHelp("brev").formula} context={`At ${inputLabel(input)}=${r.value}: Blended revenue = ${r.brev}`}>
                          <span className="cursor-help underline decoration-dotted">{r.brev}</span>
                        </FormulaTooltip>
                      </TableCell>
                      <TableCell className="text-right">
                        <FormulaTooltip label="COGS" formula={columnHelp("cogs").formula} context={`At ${inputLabel(input)}=${r.value}: COGS = ${r.cogs}`}>
                          <span className="cursor-help underline decoration-dotted">{r.cogs}</span>
                        </FormulaTooltip>
                      </TableCell>
                      <TableCell className="text-right">
                        <FormulaTooltip label="BE Packs" formula={columnHelp("bePacks").formula} context={`At ${inputLabel(input)}=${r.value}: Break-even packs = ${r.bePacks}`}>
                          <span className="cursor-help underline decoration-dotted">{r.bePacks}</span>
                        </FormulaTooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
