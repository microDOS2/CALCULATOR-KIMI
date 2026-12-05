import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import type { CalculatorState, CalculationResult } from "@/types/calculator";
import { InfoTooltip, FieldHelp } from "@/components/InfoTooltip";
import { FormulaTooltip } from "@/components/FormulaTooltip";
import { TornadoChart } from "@/components/TornadoChart";
import { money3 } from "@/lib/calculator";

interface ChartsTabProps {
  state: CalculatorState;
  result: CalculationResult;
}

interface PieTooltipPayloadItem {
  name: string;
  value: number;
  payload: {
    color: string;
    formula: string;
    context: string;
  };
}

interface CustomPieTooltipProps {
  active?: boolean;
  payload?: PieTooltipPayloadItem[];
}

function CustomPieTooltip({ active, payload }: CustomPieTooltipProps) {
  if (active && payload && payload.length) {
    const p = payload[0];
    return (
      <div className="bg-background border rounded-lg shadow-lg p-3 text-xs space-y-1 max-w-xs">
        <div className="font-semibold flex items-center gap-2">
          <span className="w-3 h-3 rounded-sm inline-block" style={{ backgroundColor: p.payload.color }} />
          {p.name}
        </div>
        <div className="font-mono text-[11px] whitespace-pre-line text-muted-foreground">{p.payload.formula}</div>
        <div className="text-muted-foreground">{p.payload.context}</div>
        <div className="font-bold">{money3(p.value)} per pack</div>
      </div>
    );
  }
  return null;
}

interface BarTooltipPayloadItem {
  name: string;
  value: number;
  dataKey: string;
}

interface CustomBarTooltipProps {
  active?: boolean;
  payload?: BarTooltipPayloadItem[];
  label?: string;
  channelProfitMeta: Array<{
    key: string;
    name: string;
    fill: string;
    formula: (ch: string, val: number) => string;
    context: string;
  }>;
}

function CustomBarTooltip({ active, payload, label, channelProfitMeta }: CustomBarTooltipProps) {
  if (active && payload && payload.length) {
    const ch = label || "";
    return (
      <div className="bg-background border rounded-lg shadow-lg p-3 text-xs space-y-2 max-w-xs">
        <div className="font-semibold">{ch} Channel</div>
        {payload.map((entry) => {
          const meta = channelProfitMeta.find((m) => m.name === entry.name);
          return (
            <div key={entry.name} className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm inline-block" style={{ backgroundColor: meta?.fill || "#888" }} />
                <span className="font-medium">{entry.name}</span>
                <span className="font-bold tabular-nums">{money3(entry.value)}</span>
              </div>
              {meta && (
                <>
                  <div className="font-mono text-[10px] whitespace-pre-line text-muted-foreground pl-5">{meta.formula(ch, entry.value)}</div>
                  <div className="text-muted-foreground pl-5">{meta.context}</div>
                </>
              )}
            </div>
          );
        })}
      </div>
    );
  }
  return null;
}

function ChartLegendItem({ label, color, value, formula, context }: {
  label: string; color: string; value: string;
  formula: string; context: string;
}) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-3 h-3 rounded-sm inline-block shrink-0" style={{ backgroundColor: color }} />
      <FormulaTooltip label={label} formula={formula} context={context}>
        <span className="cursor-help underline decoration-dotted">{label}</span>
      </FormulaTooltip>
      <span className="text-muted-foreground tabular-nums">{value}</span>
    </div>
  );
}

export function ChartsTab({ state, result }: ChartsTabProps) {
  if (result.totalPacks === 0) {
    return (
      <Card>
        <CardHeader>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-base">
                Visual Analytics
                <InfoTooltip text="Charts provide a visual representation of your cost structure and channel profitability. The pie chart breaks down what goes into each pack's cost — ingredients, packaging, shipping, overhead. The bar chart compares revenue, gross profit, and operating profit across all three channels. Use these to quickly identify your biggest cost drivers and most profitable channel." label="Charts" />
              </CardTitle>
              <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-secondary text-secondary-foreground">Auto</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">Visual breakdown of costs and channel profitability. Requires order quantities.</p>
          </div>
        </CardHeader>
        <CardContent className="p-6 text-center text-muted-foreground">
          Add quantities to the Order Composition to see charts.
        </CardContent>
      </Card>
    );
  }

  // Build enhanced cost breakdown data with formulas
  const costBreakdownWithMeta = result.costBreakdown.map((item) => ({
    ...item,
    formula: item.name === "Ingredients"
      ? `avgIngCostPerPack = totalIngCost / totalPacks\n= ${money3(result.avgIngCostPerPack)}`
      : `${item.name} = layer.costPerUnit * (unitsPerPack / unitsPerLayer) * orderQty / totalPacks\n= ${money3(item.value)}`,
    context: item.name === "Ingredients"
      ? "The largest cost driver for most physical products. Negotiate MOQ tiers or reformulate to reduce."
      : `Packaging layer cost. Review if ${item.name} can be simplified or sourced cheaper.`,
  }));

  // Channel profit data with formulas
  const channelProfitMeta = [
    {
      key: "revenue",
      name: "Revenue",
      fill: "#f59e0b",
      formula: (ch: string, val: number) => {
        const price = ch === "Retail" ? result.retail.price : ch === "Wholesale" ? result.wholesale.price : result.distributor.price;
        return `Revenue = avgPrice * totalPacks\n${ch}: ${money3(price)} * ${ch === "Retail" ? result.totalPacksR : ch === "Wholesale" ? result.totalPacksW : result.totalPacksD}\n= ${money3(val)}`;
      },
      context: "Total money coming into the business from this channel before any costs. Higher is better. Compare across channels to identify revenue concentration.",
    },
    {
      key: "gp",
      name: "Gross Profit",
      fill: "#10b981",
      formula: (ch: string, val: number) => {
        const gp = ch === "Retail" ? result.retail.gp : ch === "Wholesale" ? result.wholesale.gp : result.distributor.gp;
        return `GP = Revenue - COGS\n${ch}: ${money3(gp)} per pack\nTotal: ${money3(val)}`;
      },
      context: "Profit after direct production costs. Must be positive for channel viability. The gap between Revenue and GP shows your COGS burden.",
    },
    {
      key: "op",
      name: "Operating Profit",
      fill: "#3b82f6",
      formula: (ch: string, val: number) => {
        const op = ch === "Retail" ? result.retail.op : ch === "Wholesale" ? result.wholesale.op : result.distributor.op;
        return `OP = GP - Overhead - Shipping\n${ch}: ${money3(op)} per pack\nTotal: ${money3(val)}`;
      },
      context: "Bottom-line profit per channel after all costs. The channel with highest OP is your most profitable. Negative OP means the channel loses money.",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Sensitivity Tornado */}
      <TornadoChart state={state} />

      {/* Cost Breakdown Pie */}
      <Card>
        <CardHeader>
          <div className="space-y-1">
            <CardTitle className="text-base flex items-center gap-2">
              Cost Breakdown per Pack
              <InfoTooltip text="This pie chart shows the composition of costs in each pack you sell. Each slice represents a cost category — ingredients, packaging, shipping to customer, and allocated overhead. The largest slices are your biggest cost drivers. Use this to identify where cost reduction would have the most impact on your margins." label="Cost Pie Chart" />
            </CardTitle>
            <p className="text-xs text-muted-foreground leading-relaxed">What goes into each pack's cost. Largest slices = biggest cost reduction opportunities.</p>
          </div>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={costBreakdownWithMeta}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value }) => `${name}: ${money3(value)}`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {costBreakdownWithMeta.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomPieTooltip />} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>

          {/* Manual legend with FieldHelp for each slice */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-3 pt-3 border-t">
            {costBreakdownWithMeta.map((item) => (
              <ChartLegendItem
                key={item.name}
                label={item.name}
                color={item.color}
                value={money3(item.value)}
                formula={item.formula}
                context={item.context}
              />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Channel Profits Bar */}
      <Card>
        <CardHeader>
          <div className="space-y-1">
            <CardTitle className="text-base flex items-center gap-2">
              Channel Profit Comparison
              <InfoTooltip text="This bar chart compares the three sales channels side by side. For each channel, you see Revenue (total money coming in), Gross Profit (revenue minus direct costs), and Operating Profit (gross profit minus overhead and shipping). The channel with the highest operating profit per pack is your most profitable channel. Use this to decide where to focus sales efforts." label="Channel Bar Chart" />
            </CardTitle>
            <p className="text-xs text-muted-foreground leading-relaxed">Compare revenue, gross profit, and operating profit across all channels.</p>
          </div>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={result.channelProfits} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis tickFormatter={(v) => money3(v as number)} />
              <Tooltip content={<CustomBarTooltip channelProfitMeta={channelProfitMeta} />} />
              <Legend />
              <Bar dataKey="gp" name="Gross Profit" fill="#10b981" />
              <Bar dataKey="op" name="Operating Profit" fill="#3b82f6" />
              <Bar dataKey="revenue" name="Revenue" fill="#f59e0b" />
            </BarChart>
          </ResponsiveContainer>

          {/* Metric legend with tooltips */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-3 pt-3 border-t">
            {channelProfitMeta.map((meta) => (
              <div key={meta.key} className="flex items-center gap-2 text-xs">
                <span className="w-3 h-3 rounded-sm inline-block shrink-0" style={{ backgroundColor: meta.fill }} />
                <FieldHelp
                  label={meta.name}
                  meaning={meta.context}
                  formula={meta.formula("All channels", 0)}
                  context={`Shown per channel in the bar chart. Compare across channels to identify the strongest performer.`}
                />
                <span>{meta.name}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
