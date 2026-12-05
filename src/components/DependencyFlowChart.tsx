import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { InfoTooltip, FieldHelp } from "@/components/InfoTooltip";
import { FormulaTooltip, FormulaBadge } from "@/components/FormulaTooltip";
import { ArrowRight, ArrowDown, Layers, ShoppingCart, Truck, Building2, Users, DollarSign, TrendingUp, Package, ToggleLeft, BarChart3, Megaphone, FileInput, FileOutput } from "lucide-react";

type NodeId = string;

interface FlowNode {
  id: NodeId;
  label: string;
  icon: React.ElementType;
  color: string;
  bgColor: string;
  borderColor: string;
  description: string;
  inputs: string[];
  outputs: string[];
  formula?: React.ReactNode;
  meaning?: string;
  context?: React.ReactNode;
}

const nodes: FlowNode[] = [
  {
    id: "product",
    label: "Product",
    icon: Package,
    color: "text-blue-700",
    bgColor: "bg-blue-50",
    borderColor: "border-blue-300",
    description: "Define SKUs, ingredients, packaging",
    inputs: [],
    outputs: ["cogs"],
    formula: "COGS = Ingredients + Packaging",
    meaning: "Product configuration is the foundation of the model.",
    context: "SKUs define units per pack, retail price, and channel mix. Ingredients and packaging determine the cost to produce each pack.",
  },
  {
    id: "cogs",
    label: "COGS / Pack",
    icon: Layers,
    color: "text-blue-700",
    bgColor: "bg-blue-50",
    borderColor: "border-blue-300",
    description: "Cost to produce one pack",
    inputs: ["product"],
    outputs: ["channels", "cashflow"],
    formula: <>COGS/Pack = Ingredient Cost + Packaging Cost{"\n"}Ingredient Cost = Σ(mgPerUnit × costPerMg × unitsPerPack){"\n"}Packaging Cost = Σ(costPerUnit × unitsPerPack / unitsPerLayer)</>,
    meaning: "The direct cost to manufacture one unit before any channel, shipping, or overhead costs.",
    context: "Lower COGS means higher margins. Compare against retail price to ensure healthy gross profit.",
  },
  {
    id: "channels",
    label: "Channels",
    icon: ShoppingCart,
    color: "text-indigo-700",
    bgColor: "bg-indigo-50",
    borderColor: "border-indigo-300",
    description: "Toggle R/W/D on/off. Set prices",
    inputs: ["cogs"],
    outputs: ["shipping", "overhead", "commissions", "affiliates", "marketing", "overrides", "cashflow"],
    formula: <>Revenue = Price × Volume per channel{"\n"}Wholesale Price = Retail × (1 - wDisc%){"\n"}Distributor Price = Wholesale × (1 - dDisc%)</>,
    meaning: "Sales channels determine how products reach customers and at what price.",
    context: "Each channel has its own price, volume mix, and associated costs. Disabling a channel removes its revenue and costs from the model.",
  },
  {
    id: "shipping",
    label: "Shipping",
    icon: Truck,
    color: "text-amber-700",
    bgColor: "bg-amber-50",
    borderColor: "border-amber-300",
    description: "Per-channel carrier costs ($/pack) + employees + materials",
    inputs: ["channels"],
    outputs: ["cashflow"],
    formula: <>Ship Cost = Carrier $/pack × Volume + Personnel + Materials + Per-Pack Bonus{"\n"}Retail: weight-based brackets or flat rate{"\n"}Wholesale/Distributor: flat rate per pack</>,
    meaning: "Fulfillment and logistics costs per pack shipped.",
    context: "Shipping is a variable cost that scales with volume. Retail uses weight-based or flat rates; B2B channels use negotiated flat rates.",
  },
  {
    id: "overhead",
    label: "Overhead",
    icon: Building2,
    color: "text-slate-700",
    bgColor: "bg-slate-50",
    borderColor: "border-slate-300",
    description: "Fixed costs allocated per channel",
    inputs: ["channels"],
    outputs: ["cashflow"],
    formula: <>OH/Pack = Total OH / Volume on channels carrying OH{"\n"}Allocated only to channels where OH toggle is enabled</>,
    meaning: "Fixed monthly costs (rent, software, insurance) spread across active channels.",
    context: "Overhead is allocated proportionally to channel volume. If no channel carries overhead, per-pack OH is zero.",
  },
  {
    id: "commissions",
    label: "Commissions",
    icon: Users,
    color: "text-emerald-700",
    bgColor: "bg-emerald-50",
    borderColor: "border-emerald-300",
    description: "B2B sales team (internal)",
    inputs: ["channels"],
    outputs: ["cashflow"],
    formula: <>Commission = % of Gross Rev (B2B channels only) + Base Salary + Bonuses{"\n"}Hierarchy: Salesperson → RSM → VP → President</>,
    meaning: "Internal sales team compensation including base salary, overrides, and performance bonuses.",
    context: "Commissions are calculated on gross revenue or per-pack basis. Bonuses trigger when performance thresholds are met.",
  },
  {
    id: "affiliates",
    label: "Affiliates",
    icon: Users,
    color: "text-indigo-700",
    bgColor: "bg-indigo-50",
    borderColor: "border-indigo-300",
    description: "B2C referral partners (external)",
    inputs: ["channels"],
    outputs: ["cashflow"],
    formula: <>Affiliate Commission = % of Retail Revenue (or flat per pack/order){"\n"}Net Profit = Affiliate Revenue - COGS - Shipping - Commission</>,
    meaning: "External referral partner compensation for driving retail sales.",
    context: "Affiliates sell at retail price. Commission can be percentage-based or flat. Cookie duration and attribution model affect credit assignment.",
  },
  {
    id: "marketing",
    label: "Marketing",
    icon: Megaphone,
    color: "text-pink-700",
    bgColor: "bg-pink-50",
    borderColor: "border-pink-300",
    description: "Marketing employees (salary or hourly) + per-channel expenditures",
    inputs: ["channels"],
    outputs: ["cashflow"],
    formula: <>Marketing = Employee Costs + Channel-Tied Ad Spend{"\n"}Employee = salary or hourlyRate × hoursPerWeek × 52/12{"\n"}Expenses = Digital Ads + Trade Shows + Content + PR + Influencer</>,
    meaning: "All marketing labor and advertising spend.",
    context: "Marketing costs include both fixed (salaries) and variable (ad spend) components. Some expenses are tied to specific channels.",
  },
  {
    id: "overrides",
    label: "Overrides",
    icon: DollarSign,
    color: "text-emerald-700",
    bgColor: "bg-emerald-50",
    borderColor: "border-emerald-300",
    description: "Named individuals on any channel",
    inputs: ["channels"],
    outputs: ["cashflow"],
    formula: <>Override = % of Revenue (gross or net basis){"\n"}Net basis = Revenue - COGS for the affected channels</>,
    meaning: "Special commission payments to named individuals on selected channels.",
    context: "Overrides are distinct from the standard commission hierarchy. They can apply to any channel including affiliate.",
  },
  {
    id: "cashflow",
    label: "Cash Flow",
    icon: TrendingUp,
    color: "text-amber-700",
    bgColor: "bg-amber-50",
    borderColor: "border-amber-300",
    description: "12-month in/out projection",
    inputs: ["channels", "shipping", "overhead", "commissions", "affiliates", "marketing", "overrides"],
    outputs: ["dashboard"],
    formula: <>Net Cash = Cash In - Cash Out{"\n"}Cash In = Revenue Collected + Subscription Revenue{"\n"}Cash Out = COGS + OH + Ship + Comm + Mktg + Overrides + Debt + CapEx</>,
    meaning: "Monthly projection of cash receipts and disbursements over 12 months.",
    context: "Cash flow timing matters: revenue is collected after customer payment terms; COGS is paid after inventory lead time + supplier terms.",
  },
  {
    id: "dashboard",
    label: "Dashboard",
    icon: BarChart3,
    color: "text-violet-700",
    bgColor: "bg-violet-50",
    borderColor: "border-violet-300",
    description: "KPIs, sanity checks, audit trail",
    inputs: ["cashflow"],
    outputs: ["export"],
    formula: <>Blended Margin = Blended GP / Blended Revenue{"\n"}Break-Even = Fixed Costs / Contribution per Pack{"\n"}Operating Profit = GP - Overhead - Shipping</>,
    meaning: "Executive summary of key performance indicators and validation checks.",
    context: "The dashboard aggregates all model outputs into actionable metrics. Sanity checks flag values outside industry benchmarks.",
  },
  {
    id: "import",
    label: "CSV Import",
    icon: FileInput,
    color: "text-sky-700",
    bgColor: "bg-sky-50",
    borderColor: "border-sky-300",
    description: "Bulk data entry via CSV files or paste: Product ingredients, Marketing employees/expenses, Shipping employees/materials",
    inputs: [],
    outputs: ["product", "marketing", "shipping"],
    formula: "Paste or upload .csv/.txt → validate → preview → import into target tab",
    meaning: "Rapid data entry by importing structured CSV files.",
    context: "Import supports product ingredients, marketing team/expenses, and shipping team/materials. All imports are validated before application.",
  },
  {
    id: "export",
    label: "Export",
    icon: FileOutput,
    color: "text-sky-700",
    bgColor: "bg-sky-50",
    borderColor: "border-sky-300",
    description: "Export results: .channelcalc scenario files, CSV per-tab data, PDF one-pager, Excel full export",
    inputs: ["dashboard"],
    outputs: [],
    formula: "Full model state → .channelcalc / CSV / PDF / Excel",
    meaning: "Download model data in multiple formats for sharing or archiving.",
    context: "Scenario files preserve the complete model state. CSV exports raw tables. PDF generates a summary one-pager. Excel creates a multi-sheet workbook.",
  },
];

const edges = [
  { from: "product", to: "cogs", label: "produces" },
  { from: "cogs", to: "channels", label: "subtracts from" },
  { from: "channels", to: "shipping", label: "needs" },
  { from: "channels", to: "overhead", label: "carries" },
  { from: "channels", to: "commissions", label: "generates" },
  { from: "channels", to: "affiliates", label: "feeds" },
  { from: "channels", to: "marketing", label: "promotes" },
  { from: "channels", to: "overrides", label: "feeds" },
  { from: "channels", to: "cashflow", label: "revenue" },
  { from: "shipping", to: "cashflow", label: "cost" },
  { from: "overhead", to: "cashflow", label: "cost" },
  { from: "commissions", to: "cashflow", label: "payout" },
  { from: "affiliates", to: "cashflow", label: "payout" },
  { from: "marketing", to: "cashflow", label: "spend" },
  { from: "overrides", to: "cashflow", label: "payout" },
  { from: "cashflow", to: "dashboard", label: "drives" },
  { from: "import", to: "product", label: "ingredients CSV" },
  { from: "import", to: "marketing", label: "employees/expenses CSV" },
  { from: "import", to: "shipping", label: "employees/materials CSV" },
  { from: "dashboard", to: "export", label: "results" },
];

export function DependencyFlowChart() {
  const [horizontal, setHorizontal] = useState(() => typeof window !== "undefined" && window.innerWidth >= 640);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);

  const activeNode = hoveredNode ? nodes.find((n) => n.id === hoveredNode) || null : null;
  const activeEdges = hoveredNode
    ? edges.filter((e) => e.from === hoveredNode || e.to === hoveredNode)
    : [];

  return (
    <Card className="min-w-0 shadow-md">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <CardTitle className="text-sm flex items-center gap-2 flex-wrap">
            <ToggleLeft className="h-4 w-4 text-sky-500" />
            Model Interdependency Flow
            <InfoTooltip
              text="This diagram shows how every component of your model connects. Hover, tap, click, or move keyboard focus to a node to see its description, formula, and relationships. Use the toggle to switch between horizontal and vertical views."
              label="Flow Chart"
            />
          </CardTitle>
          <div className="flex items-center gap-3">
            <Label className="text-xs text-muted-foreground cursor-pointer flex items-center gap-1.5">
              <Switch checked={horizontal} onCheckedChange={setHorizontal} className="scale-75" />
              {horizontal ? "Horizontal View" : "Vertical View"}
              <FieldHelp
                label="Layout Toggle"
                meaning="Switch between horizontal and vertical flow chart layouts."
                context="Horizontal view is better for wide screens. Vertical view stacks nodes top-to-bottom for mobile and narrow viewports."
              />
            </Label>
          </div>
        </div>
      </CardHeader>
      <CardContent className="min-w-0">
        <div className={horizontal ? "max-w-full overflow-x-auto" : "max-w-full"}>
          {/* Flow visualization */}
          <div
            className={`flex ${horizontal ? "flex-row items-start gap-3 min-w-[900px]" : "flex-col gap-4"} py-2`}
          >
            {/* IMPORT LAYER — left side */}
            <div className={`flex ${horizontal ? "flex-col gap-2 justify-center" : "flex-row gap-2 w-full justify-center"} ${horizontal ? "min-w-[90px]" : ""}`}>
              <div className="text-[9px] text-sky-600 font-medium text-center uppercase tracking-wider mb-1">Data In</div>
              {renderNode("import", horizontal, hoveredNode, setHoveredNode, activeEdges)}
            </div>

            {horizontal && renderArrow(horizontal)}

            {/* MAIN FLOW */}
            <div className={`flex ${horizontal ? "flex-row items-center gap-3 flex-1" : "flex-col gap-4 w-full"}`}>
              {/* Row 1: Product → COGS */}
              <div className={`flex ${horizontal ? "flex-row items-center gap-3" : "flex-col gap-2"} ${horizontal ? "" : "w-full"}`}>
                {renderNodePair("product", "cogs", horizontal, hoveredNode, setHoveredNode, activeEdges)}
              </div>

              {/* Arrow to channels */}
              {renderArrow(horizontal)}

              {/* Row 2: Channels (center hub) */}
              <div className={`flex ${horizontal ? "flex-row items-center gap-3" : "flex-col gap-2"} ${horizontal ? "" : "w-full"}`}>
                {renderNode("channels", horizontal, hoveredNode, setHoveredNode, activeEdges)}
              </div>

              {/* Arrow to cost centers */}
              {renderArrow(horizontal)}

              {/* Row 3: Cost Centers */}
              <div className={`flex ${horizontal ? "flex-col gap-2" : "flex-row flex-wrap gap-2"} ${horizontal ? "" : "w-full justify-center"}`}>
                {["shipping", "overhead", "commissions", "affiliates", "marketing", "overrides"].map((id) =>
                  <div key={id} className={horizontal ? "" : "flex-1 min-w-[100px] max-w-[140px]"}>
                    {renderNode(id, horizontal, hoveredNode, setHoveredNode, activeEdges)}
                  </div>
                )}
              </div>

              {/* Arrow to cash flow */}
              {renderArrow(horizontal)}

              {/* Row 4: Cash Flow */}
              <div className={`flex ${horizontal ? "flex-row items-center gap-3" : "flex-col gap-2"} ${horizontal ? "" : "w-full"}`}>
                {renderNode("cashflow", horizontal, hoveredNode, setHoveredNode, activeEdges)}
              </div>

              {/* Arrow to dashboard */}
              {renderArrow(horizontal)}

              {/* Row 5: Dashboard */}
              <div className={`flex ${horizontal ? "flex-row items-center gap-3" : "flex-col gap-2"} ${horizontal ? "" : "w-full"}`}>
                {renderNode("dashboard", horizontal, hoveredNode, setHoveredNode, activeEdges)}
              </div>
            </div>

            {horizontal && renderArrow(horizontal)}

            {/* EXPORT LAYER — right side */}
            <div className={`flex ${horizontal ? "flex-col gap-2 justify-center" : "flex-row gap-2 w-full justify-center"} ${horizontal ? "min-w-[90px]" : ""}`}>
              <div className="text-[9px] text-sky-600 font-medium text-center uppercase tracking-wider mb-1">Data Out</div>
              {renderNode("export", horizontal, hoveredNode, setHoveredNode, activeEdges)}
            </div>
          </div>
        </div>

        {/* Detail panel */}
        {activeNode && (
          <div className="mt-4 p-3 rounded-lg border bg-primary/5 text-sm space-y-1.5">
            <div className="flex items-center gap-2">
              <activeNode.icon className={`h-4 w-4 ${activeNode.color}`} />
              <span className="font-semibold">{activeNode.label}</span>
              {activeNode.formula && (
                <FormulaBadge
                  formula={activeNode.formula}
                  label={activeNode.label}
                  meaning={activeNode.meaning}
                  context={activeNode.context}
                />
              )}
            </div>
            <p className="text-xs text-muted-foreground">{activeNode.description}</p>
            {activeNode.formula && (
              <FormulaTooltip formula={activeNode.formula} label={activeNode.label} meaning={activeNode.meaning} context={activeNode.context}>
                <p className="text-xs font-mono text-primary bg-primary/10 rounded px-2 py-1 cursor-help">
                  {typeof activeNode.formula === "string" ? activeNode.formula : "ƒ View formula"}
                </p>
              </FormulaTooltip>
            )}
            {activeEdges.length > 0 && (
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted-foreground pt-1">
                {activeEdges.map((e) => (
                  <span key={`${e.from}-${e.to}`}>
                    {e.from === hoveredNode
                      ? `→ ${nodes.find((n) => n.id === e.to)?.label} (${e.label})`
                      : `← ${nodes.find((n) => n.id === e.from)?.label} (${e.label})`}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Legend */}
        <div className="mt-4 pt-3 border-t text-[10px] text-muted-foreground flex flex-wrap gap-x-4 gap-y-1">
          <span className="font-medium">Color Key:</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-400" /> Foundation</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-indigo-400" /> B2C Sales</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400" /> Shipping</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-400" /> Overhead</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-pink-400" /> Marketing</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-400" /> Commissions/Overrides</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-violet-400" /> Dashboard</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-sky-400" /> Import/Export</span>
        </div>
      </CardContent>
    </Card>
  );
}

function renderNode(
  id: string,
  horizontal: boolean,
  hovered: string | null,
  setHovered: (id: string | null) => void,
  activeEdges: Array<{ from: string; to: string; label: string }>
) {
  const node = nodes.find((n) => n.id === id)!;
  const isHovered = hovered === id;
  const isConnected = activeEdges.some((e) => e.from === id || e.to === id);
  const dimmed = hovered && !isHovered && !isConnected;

  const Icon = node.icon;

  return (
    <button
      type="button"
      aria-label={`${node.label}: show model connection details`}
      aria-pressed={isHovered}
      className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border-2 transition-all ${
        horizontal ? "min-w-[90px]" : "w-full"
      } ${node.bgColor} ${node.borderColor} ${
        isHovered ? "ring-2 ring-offset-1 ring-sky-400 scale-105" : ""
      } ${dimmed ? "opacity-40" : "opacity-100"} hover:shadow-md cursor-pointer text-left`}
      onMouseEnter={() => setHovered(id)}
      onMouseLeave={() => setHovered(null)}
      onClick={() => setHovered(id)}
      onFocus={() => setHovered(id)}
      onBlur={() => setHovered(null)}
    >
      <Icon className={`h-3.5 w-3.5 shrink-0 ${node.color}`} />
      <div className="min-w-0">
        <div className="flex items-center gap-0.5">
          <p className={`text-[10px] font-semibold ${node.color} truncate`}>{node.label}</p>
          {node.formula && (
            <FormulaBadge
              formula={node.formula}
              label={node.label}
              meaning={node.meaning}
              context={node.context}
            />
          )}
        </div>
        {!horizontal && <p className="text-[9px] text-muted-foreground truncate">{node.description}</p>}
      </div>
    </button>
  );
}

function renderNodePair(
  id1: string,
  id2: string,
  horizontal: boolean,
  hovered: string | null,
  setHovered: (id: string | null) => void,
  activeEdges: Array<{ from: string; to: string; label: string }>
) {
  return (
    <>
      {renderNode(id1, horizontal, hovered, setHovered, activeEdges)}
      {renderSmallArrow(horizontal)}
      {renderNode(id2, horizontal, hovered, setHovered, activeEdges)}
    </>
  );
}

function renderArrow(horizontal: boolean) {
  if (horizontal) {
    return <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />;
  }
  return <ArrowDown className="h-4 w-4 text-muted-foreground mx-auto" />;
}

function renderSmallArrow(horizontal: boolean) {
  if (horizontal) {
    return <ArrowRight className="h-3 w-3 text-muted-foreground/50 shrink-0" />;
  }
  return <ArrowDown className="h-3 w-3 text-muted-foreground/50 mx-auto" />;
}
