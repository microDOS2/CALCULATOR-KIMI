import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { BarChart3, CheckCircle, List, Package, Save, Search, ShoppingCart } from "lucide-react";
import { HelpWorkflow } from "@/components/HelpVisual";

interface FeatureItem {
  text: string;
}

interface FeatureSection {
  number: number;
  title: string;
  items: FeatureItem[];
  groupColor: string;
  groupName: string;
}

// Color mapping for tab groups
const groupColors: Record<string, { badge: string; text: string; border: string; name: string }> = {
  core:      { badge: "bg-blue-100 text-blue-700",       text: "text-blue-700",       border: "border-l-blue-400",       name: "Foundation" },
  b2c:       { badge: "bg-indigo-100 text-indigo-700",   text: "text-indigo-700",     border: "border-l-indigo-400",     name: "B2C Sales" },
  b2b:       { badge: "bg-teal-100 text-teal-700",       text: "text-teal-700",       border: "border-l-teal-400",       name: "B2B Sales" },
  ops:       { badge: "bg-emerald-100 text-emerald-700", text: "text-emerald-700",    border: "border-l-emerald-400",    name: "Operations" },
  power:     { badge: "bg-violet-100 text-violet-700",   text: "text-violet-700",     border: "border-l-violet-400",     name: "Dashboard & Power" },
  forecast:  { badge: "bg-amber-100 text-amber-700",       text: "text-amber-700",       border: "border-l-amber-400",       name: "Forecasting" },
  manage:    { badge: "bg-slate-100 text-slate-700",       text: "text-slate-700",       border: "border-l-slate-400",       name: "Management" },
  simulate:  { badge: "bg-rose-100 text-rose-700",         text: "text-rose-700",        border: "border-l-rose-400",         name: "Simulate" },
  system:    { badge: "bg-gray-100 text-gray-700",          text: "text-gray-700",        border: "border-l-gray-400",          name: "System" },
};

const features: FeatureSection[] = [
  {
    number: 1,
    title: "You Choose What Is Active",
    groupColor: "system",
    groupName: "Core Design",
    items: [
      { text: "All channels start OFF — Retail, Wholesale, Distributor all unchecked. User must consciously enable each channel" },
      { text: "All subscription plans start INACTIVE — user must enable each plan individually" },
      { text: "All commission channel checkboxes start unchecked — user must assign each person to channels" },
      { text: "Wholesale/Distributor shipping defaults to $0 — user must define based on actual freight costs" },
      { text: "Only Retail shipping has a default ($2.50/pack) — consumer parcel shipping has a standard range" },
      { text: "Editable examples — sample products and costs are included for exploration; review and replace them with your own assumptions" },
    ],
  },
  {
    number: 2,
    title: "Bulk Import & Export",
    groupColor: "system",
    groupName: "Core Design",
    items: [
      { text: "CSV Import with File Picker — Upload .csv or .txt files via Choose File button on every supported tab" },
      { text: "CSV Import by Paste — Paste CSV text directly into a textarea for quick data entry" },
      { text: "Template Download — Every import tab provides a Download Template button with example rows showing exact column format" },
      { text: "Validation & Preview — Preview button validates all rows, shows error count and details, confirms valid rows before import" },
      { text: "CSV Export — Download current data as .csv from Marketing Employees, Marketing Expenses, Shipping Employees, Shipping Materials" },
      { text: "Scenario Files (.channelcalc) — Export any saved scenario as a .channelcalc file (JSON format). Import .channelcalc files to restore full model state" },
      { text: "Product Ingredients CSV Import (Tab 1) — Bulk-import ingredients: name, mgPerUnit, costPerMg, supplierPaymentDays. Paste from spreadsheet" },
      { text: "Marketing Employees CSV Import — Import: name, title, isHourly, salary, hourlyRate, hoursPerWeek" },
      { text: "Marketing Expenses CSV Import — Import: category, name, amount, channelR, channelW, channelD" },
      { text: "Shipping Employees CSV Import — Import: name, title, isHourly, salary, hourlyRate, hoursPerWeek, perItemBonus, perItemBonusEnabled" },
      { text: "Shipping Materials CSV Import — Import: name, costPerPack" },
    ],
  },
  {
    number: 3,
    title: "Core Product Modeling (Tab 1: Product)",
    groupColor: "core",
    groupName: "Core Setup",
    items: [
      { text: "Multi-SKU Support — Add/remove unlimited SKUs, each with units-per-pack, retail price, and channel mix split (Retail/Wholesale/Distributor)" },
      { text: "Ingredient Management — Add/remove unlimited ingredients with mg-per-unit, cost-per-mg, and supplier payment terms (NET days)" },
      { text: "MOQ Pricing Tiers — Volume-based cost discounts per ingredient (e.g., \"$0.70/mg at 1kg, $0.55/mg at 5kg\") with tier add/remove" },
      { text: "CSV Bulk Import — Paste a spreadsheet of ingredients to import 20+ ingredients in seconds" },
      { text: "Order Composition — Define how many packs of each SKU per order (drives blended calculations and PO generation)" },
      { text: "mg/oz Unit Toggle — Switch between milligrams and ounces system-wide" },
    ],
  },
  {
    number: 4,
    title: "Per-SKU Packaging (Tab 2: Packaging)",
    groupColor: "core",
    groupName: "Core Setup",
    items: [
      { text: "Unlimited Packaging Layers per SKU — Jar, bottle, label, box, etc." },
      { text: "Cost & Weight per Layer — Cost per unit + weight in grams per unit" },
      { text: "Weight Contributes to Shipping — Total package weight used by weight-based shipping rate table" },
    ],
  },
  {
    number: 5,
    title: "B2C Sales — Retail + Affiliates (Tab 4)",
    groupColor: "b2c",
    groupName: "B2C Sales",
    items: [
      { text: "Channel Toggles — Retail starts inactive and is enabled only when you choose it" },
      { text: "Retail Price Configuration — Set direct-to-consumer selling price" },
      { text: "Per-Channel Shipping — Retail shipping cost ($/pack), defaults to $2.50 with cost-per-pack tooltip" },
      { text: "Flat Shipping Rate Per Channel — Fixed cost per pack per channel (not inherited across channels)" },
      { text: "Retail Weight-Based Shipping Rates — Carrier-like retail pricing with editable weight brackets; W/D remain flat-rate" },
      { text: "Retail Sales Tax — Configurable sales tax rate with customer-facing price display" },
      { text: "Affiliate Program — B2C referral channel; only active when Retail is enabled" },
      { text: "Commission Types — Percentage, flat per pack, or flat per order; product-only or total basis" },
      { text: "Attribution Model — First Click or Last Click with editable cookie duration" },
      { text: "Volume Assumptions — Monthly referrals, avg order size, click-to-purchase rate" },
      { text: "Payout Schedule — Day of month, delay period, minimum threshold" },
      { text: "Impact Summary — Gross revenue, commission cost, net profit, commission % of revenue" },
    ],
  },
  {
    number: 6,
    title: "B2B Sales — Wholesale + Distributor (Tab 5)",
    groupColor: "b2b",
    groupName: "B2B Sales",
    items: [
      { text: "Channel Toggles — Wholesale and Distributor start inactive and are enabled only when you choose them" },
      { text: "Wholesale Discount — Percentage discount off retail price that retailers pay" },
      { text: "Distributor Discount — Deeper percentage off retail price for distributors" },
      { text: "Per-Channel Shipping — W/D shipping defaults to $0 (must be user-defined). Cost-per-pack tooltip with pallet example" },
      { text: "Import Duty — Configurable import duty rate on distributor channel" },
      { text: "Empty-State Warning — Prominent message when no B2B channels enabled" },
    ],
  },
  {
    number: 7,
    title: "Overhead Management (Tab 3: Costs)",
    groupColor: "core",
    groupName: "Core Setup",
    items: [
      { text: "Unlimited Overhead Items — Rent, salaries, utilities, marketing, etc." },
      { text: "Per-Channel Allocation — Toggle overhead attribution to R/W/D channels independently" },
      { text: "Monthly Volume Management — Set qty per SKU for blended calculations" },
    ],
  },
  {
    number: 8,
    title: "Marketing Employees (Tab 20)",
    groupColor: "ops",
    groupName: "Operations",
    items: [
      { text: "Unlimited Marketing Employees — Name, title, and compensation per employee" },
      { text: "Salary or Hourly Toggle — Each employee can be set to fixed monthly salary OR hourly rate with hours/week" },
      { text: "Hourly Computation — Monthly = hourly rate x hours/week x 52 / 12 (shown in real-time)" },
      { text: "Annual Cost Display — Computed annual cost for budget planning and investor discussions" },
      { text: "Summary Cards — Team size, total salaries/mo, total expenditures/mo, grand total marketing/mo" },
      { text: "Marketing Expenditures — Per-channel variable costs: Digital Ads, Trade Shows, Content, PR, Influencer, Custom" },
      { text: "Per-Channel Attribution — Each expenditure toggled to Retail, Wholesale, Distributor independently" },
    ],
  },
  {
    number: 9,
    title: "Shipping Employees (Tab 21)",
    groupColor: "ops",
    groupName: "Operations",
    items: [
      { text: "Unlimited Shipping Employees — Name, title, compensation, and production bonus per employee" },
      { text: "Salary or Hourly Toggle — Fixed monthly salary OR hourly rate with hours/week computation" },
      { text: "Per-Pack Production Bonus — Optional variable bonus paid on every pack shipped through any channel" },
      { text: "Bonus Enable/Disable — Toggle bonus on/off per employee without removing the rate" },
      { text: "Shipping Materials — Per-pack material costs: boxes, tape, labels, bubble wrap, etc." },
      { text: "Cost Summary — Carrier cost, materials, fixed personnel, variable personnel, total per pack" },
      { text: "Summary Cards — Team members, base salaries/mo, per-pack bonus total, materials/pack" },
    ],
  },
  {
    number: 10,
    title: "Purchase Orders (Tab 6: Orders)",
    groupColor: "ops",
    groupName: "Operations",
    items: [
      { text: "Auto-Generated PO Line Items — Per-SKU totals with profit breakdown by channel" },
      { text: "Grand Totals — Total qty, profit, COGS, and average cost/profit per unit" },
    ],
  },
  {
    number: 11,
    title: "Commission Hierarchy (Tab 7: Commissions)",
    groupColor: "ops",
    groupName: "Operations",
    items: [
      { text: "4-Tier Sales Org — President, VPs, RSMs, Salespersons" },
      { text: "Two Compensation Types — Percent of gross revenue OR per-pack flat rate" },
      { text: "Per-Channel Assignment — Each person can be assigned to R/W/D independently" },
      { text: "Performance Bonuses — Per-salesperson bonuses triggered by units, gross revenue, or gross profit thresholds" },
      { text: "Total Commission Summary — Aggregate commission cost, % of revenue, % of operating profit" },
    ],
  },
  {
    number: 12,
    title: "Overrides — Named Individuals (Tab 9)",
    groupColor: "ops",
    groupName: "Operations",
    items: [
      { text: "Named Individual Payments — A third payment system separate from Affiliates and Commissions" },
      { text: "Unlimited Override Entries — Each with name, percentage, gross/net basis, and channel selection" },
      { text: "Per-Override Channel Toggles — Apply to Retail, Wholesale, Distributor, and/or Affiliate independently" },
      { text: "Gross vs Net Basis — Calculate on total revenue or revenue after COGS deductions" },
      { text: "Enable/Disable Toggle — Activate or deactivate individual overrides without deleting" },
      { text: "Monthly Impact Preview — Shows dollar amount and which channels contribute" },
      { text: "Summary Cards — Total entries, active count, monthly cost, annual cost" },
      { text: "Cash Flow Integration — Override payouts appear as recurring monthly cash outflows" },
      { text: "Sanity Check — Warns if total override costs exceed 10% of revenue" },
    ],
  },
  {
    number: 13,
    title: "Third-Party Services (Tab 8)",
    groupColor: "ops",
    groupName: "Operations",
    items: [
      { text: "5 Pre-Loaded Company Templates — Sales, Operations, Fulfillment, Business Management, Marketing — each with 25 line items" },
      { text: "Toggle Inclusion — Include/exclude entire companies" },
      { text: "Per-Line Cost Entry — Set cost for each service line item" },
    ],
  },
  {
    number: 14,
    title: "Visual Analytics (Tab 10: Charts)",
    groupColor: "ops",
    groupName: "Operations",
    items: [
      { text: "Sensitivity Tornado Chart — 8-input diverging bar chart showing +/-10% impact on blended gross margin" },
      { text: "Cost Breakdown Pie Chart — Ingredients, packaging, shipping, overhead per pack with auto-colors" },
      { text: "Channel Profit Comparison Bar Chart — Revenue, gross profit, operating profit side-by-side" },
    ],
  },
  {
    number: 15,
    title: "Executive Dashboard (Tab 11) — Mission Control",
    groupColor: "power",
    groupName: "Dashboard & Power",
    items: [
      { text: "10 Live KPI Cards — Blended Margin, Blended Revenue / Pack, Monthly Volume, COGS/Pack, Retail GP, Wholesale GP, Distributor GP, Shipping/Pack, Top Cost Driver, Tax/Campaign Impact" },
      { text: "Industry Benchmark Overlays — Supplement industry ranges displayed on select KPIs (e.g., \"Industry: 45%-75%\")" },
      { text: "Trend Indicators — Up/down/neutral arrows with color coding" },
      { text: "Sanity Checks Panel — 9 automated validations: COGS ratio, blended margin, break-even feasibility, channel profitability, subscription churn, cash flow balance, campaign net effect, overhead ratio, override cost ratio. Sorted by severity (error/warning/ok) with detailed corrective guidance" },
      { text: "Assumptions Audit Trail — Complete categorized listing of every assumption in the model (Product, Ingredients, Packaging, Channels, Shipping, Overhead, Tax, Volume, Cash Flow, Subscriptions, Campaigns) with current value and business impact" },
    ],
  },
  {
    number: 16,
    title: "Goal Seek / Target Finder (Tab 12)",
    groupColor: "power",
    groupName: "Dashboard & Power",
    items: [
      { text: "Reverse Solver — Pick a target metric, pick an adjustable input, solver finds the exact value" },
      { text: "5 Target Metrics — Total Gross Profit, Blended Gross Margin %, Blended Revenue / Pack, COGS/Pack, Monthly Volume" },
      { text: "7 Adjustable Inputs — Retail Price, Wholesale Discount, Distributor Discount, Ingredient Cost (multiplier), Packaging Cost (multiplier), Shipping Cost, Monthly Volume" },
      { text: "30-Iteration Binary Search — Precision convergence with unreachable-target detection" },
    ],
  },
  {
    number: 17,
    title: "Batch What-If Testing (Tab 13)",
    groupColor: "power",
    groupName: "Dashboard & Power",
    items: [
      { text: "Multi-Value Comparison Table — Enter comma-separated values, get instant comparison" },
      { text: "5 Input Variables — Retail Price, Wholesale Discount, Distributor Discount, Ingredient Cost (multiplier), Shipping Cost" },
      { text: "Color-Coded Rows — Green when profit improves vs. prior row, red when it declines" },
    ],
  },
  {
    number: 18,
    title: "Subscription Modeling (Tab 14)",
    groupColor: "forecast",
    groupName: "Forecasting",
    items: [
      { text: "All Plans Start INACTIVE — User must consciously enable each subscription plan" },
      { text: "Unlimited Subscription Plans — Monthly price, starting subscribers, growth rate, churn rate, CAC" },
      { text: "Plan Items — Assign SKUs with packs-per-month to each plan" },
      { text: "12-Month Projection Table — Starting/ending subscribers, new/churned, revenue, COGS, gross profit, cumulative metrics" },
      { text: "Per-Plan Charts — Subscriber growth curve + monthly revenue chart" },
      { text: "Summary Metrics — MRR, ARR, LTV, payback months per plan and combined totals" },
    ],
  },
  {
    number: 19,
    title: "Cash Flow Forecasting (Tab 15)",
    groupColor: "forecast",
    groupName: "Forecasting",
    items: [
      { text: "12-Month Monthly Projection — Starting balance, cash in, cash out, net flow, ending balance with full line-item detail" },
      { text: "Empty-State Warning — Alert when no channels enabled: \"No Revenue — No Cash In\"" },
      { text: "Weekly View Toggle — Switch to 52-week granularity" },
      { text: "Payment Term Modeling — NET 0/30/60/90 per channel with realistic cash collection delays" },
      { text: "Supplier Payment Terms — Per-ingredient payment days affect cash outflow timing" },
      { text: "Inventory Lead Time — Days from PO to delivery" },
      { text: "Capital Expenditures — One-time investments by month" },
      { text: "Debt Service — Fixed monthly loan payments" },
      { text: "Visual Cash Balance Chart — 12-month bar chart of ending balances" },
      { text: "Automatic Risk Warnings — Red alerts when balance drops below $5,000" },
    ],
  },
  {
    number: 20,
    title: "Campaign/Promotion Modeling (Tab 16)",
    groupColor: "forecast",
    groupName: "Forecasting",
    items: [
      { text: "Unlimited Campaigns — Name, discount %, duration in weeks, affected channels, expected volume uplift %" },
      { text: "Impact Analysis — Revenue At Risk, Margin Compression, Net Annual Effect with green/red indicators" },
      { text: "Before/During/After Chart — Visual revenue comparison across campaign phases" },
    ],
  },
  {
    number: 21,
    title: "Scenario Management (Tab 17)",
    groupColor: "manage",
    groupName: "Management",
    items: [
      { text: "Save Scenarios with Labels & Notes — Descriptive notes explain the rationale behind each saved state" },
      { text: "Load / Delete / Clear All — Full CRUD for saved scenarios" },
      { text: "Browser Persistence — Saved scenarios survive browser restarts on this device" },
      { text: "50-Scenario Limit — Automatic FIFO when limit reached" },
    ],
  },
  {
    number: 22,
    title: "Side-by-Side Comparison (Tab 18)",
    groupColor: "manage",
    groupName: "Management",
    items: [
      { text: "Two-Scenario Comparison — Load any two saved scenarios" },
      { text: "13 Key Metrics Compared — Price, margin, break-even, volume, profit, shipping, COGS" },
      { text: "Green/Red Delta Indicators — Percentage change with color coding" },
      { text: "Notes Display — Scenario notes shown in dropdowns and card headers" },
    ],
  },
  {
    number: 23,
    title: "Change History (Tab 19)",
    groupColor: "manage",
    groupName: "Management",
    items: [
      { text: "Change Logging — Every meaningful edit recorded with timestamp, category, field, old value, and new value" },
      { text: "16 Categories — Product, Ingredients, Packaging, Channels, Shipping, Overhead, Tax, Volume, Cash Flow, Subscriptions, Commissions, Overrides, Affiliates, Campaigns, Third Party, System" },
      { text: "Category Filter — Focus on a specific area of your model" },
      { text: "Search — Filter by field name, old value, or new value" },
      { text: "Summary Stats — Total entries, categories touched, first/latest change with relative timestamps" },
      { text: "Add and Remove Logging — Tracks new and deleted products, ingredients, overrides, commission roles, subscription plans, and overhead items" },
      { text: "Automatic Change Detection — Compares previous and current values to record edits" },
      { text: "Channel Configuration Logging — Every include/exclude change tracked for Retail, Wholesale, Distributor" },
      { text: "Subscription Plan Logging — Every plan enabled/disabled tracked" },
      { text: "500-Entry History — Keeps the most recent entries and automatically removes the oldest" },
      { text: "Clearable — One-click clear with confirmation" },
    ],
  },
  {
    number: 24,
    title: "Live Simulation (Tab Simulate / Floating Panel)",
    groupColor: "simulate",
    groupName: "Simulate",
    items: [
      { text: "Draft Changes — Experiment without modifying your actual model" },
      { text: "8 Adjustable Sliders — Retail Price, Units/Pack, Wholesale Discount, Distributor Discount, Monthly Volume, Subscription Price, Growth Rate, Churn Rate" },
      { text: "12 Comparison Cards — Real-time comparison of your actual model and draft changes" },
      { text: "Apply Button — Commit shadow changes to your real model" },
      { text: "Reset Button — Revert shadow to match base state" },
    ],
  },
  {
    number: 25,
    title: "System Features",
    groupColor: "system",
    groupName: "System",
    items: [
      { text: "50-Step Undo/Redo — Ctrl+Z / Ctrl+Y with visual buttons in header" },
      { text: "Auto-Save — Saves your work every 30 seconds in this browser" },
      { text: "Session Recovery — Recovery dialog on re-open if unsaved work detected" },
      { text: "Compact Share Links — Copies a compressed link containing your current model" },
      { text: "Dependency Flow Chart — Interactive visual diagram showing how every model component connects (horizontal/vertical toggle)" },
      { text: "Step-by-Step Tutorial — 5-step essential workflow with visual guides and direct tab links, re-openable via Tutorial" },
      { text: "PDF Export — Branded one-pager with Executive Summary, Channel Profitability, Cost Structure, Break-Even Analysis" },
      { text: "CSV Export — All key metrics in spreadsheet format" },
      { text: "Excel Export — Full data export" },
      { text: "Quick Tour — 3-screen orientation with a choice to continue learning or explore independently" },
      { text: "Comprehensive User Guide — All 22 tabs with an essential workflow, common terms, cost-per-pack explanation, import reference, and model-connection chart" },
      { text: "Feature List Button — Complete inventory of all 25 feature categories organized by tab group" },
      { text: "Info Tooltips Everywhere — Detailed explanations on every input and metric" },
      { text: "Color-Coded Tool Cards — Every advanced feature in a visually distinct card" },
      { text: "Tab Color Groups — Visual navigation: Blue (Foundation), Indigo (B2C), Teal (B2B), Emerald (Ops), Violet (Dashboard), Amber (Forecast), Slate (Manage), Rose (Simulate)" },
      { text: "Mobile Responsive — Tables become card stacks on phones/tablets" },
      { text: "Compatibility Updates — Older saved models are updated automatically when the app changes" },
      { text: "Sticky Header — Toolbar stays visible while scrolling" },
    ],
  },
];

export function FeatureList({
  showLabel = false,
  onOpenTab,
}: {
  showLabel?: boolean;
  onOpenTab?: (tab: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const visibleSections = features.map((section) => {
    const sectionMatches = `${section.title} ${section.groupName}`.toLowerCase().includes(normalizedQuery);
    if (sectionMatches) return section;
    return {
      ...section,
      items: section.items.filter((item) => item.text.toLowerCase().includes(normalizedQuery)),
    };
  }).filter((section) => section.items.length > 0);

  const openTab = (tab: string) => {
    setOpen(false);
    onOpenTab?.(tab);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" title="Open the feature overview" className="gap-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 shadow-sm">
          <List className="h-4 w-4 text-blue-600" /> <span className={showLabel ? "inline" : "hidden sm:inline"}>Features</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto grid-cols-[minmax(0,1fr)] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-lg flex items-center gap-2">
            <List className="h-5 w-5 text-primary" />
            Feature overview
          </DialogTitle>
          <DialogDescription className="text-sm">
            Start with the main workflows, then search or expand any of the 25 categories for details.
          </DialogDescription>
        </DialogHeader>

        <HelpWorkflow
          ariaLabel="Main feature workflows"
          onOpenTab={openTab}
          items={[
            { label: "Product", description: "Model items and ingredients", icon: Package, tab: "product" },
            { label: "Costs", description: "Set channels and costs", icon: ShoppingCart, tab: "costs" },
            { label: "Dashboard", description: "Review results and warnings", icon: BarChart3, tab: "dashboard" },
            { label: "Scenarios", description: "Save and compare options", icon: Save, tab: "scenarios" },
          ]}
        />

        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search features, for example shipping or export"
            aria-label="Search features"
            className="pl-9"
          />
        </div>

        <p className="text-xs text-muted-foreground" aria-live="polite">
          {visibleSections.length} {visibleSections.length === 1 ? "category" : "categories"} shown. Select a category to expand it.
        </p>

        <div className="space-y-2 text-sm">
          {visibleSections.map((section) => {
            const colors = groupColors[section.groupColor] || groupColors.system;
            return (
              <details key={section.number} open={normalizedQuery ? true : undefined} className={`rounded-lg border border-l-4 ${colors.border} bg-card`}>
                <summary className="cursor-pointer list-none p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="flex items-center gap-2">
                    <span className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${colors.badge} text-xs font-bold`}>
                      {section.number}
                    </span>
                    <span className={`min-w-0 flex-1 font-semibold ${colors.text}`}>{section.title}</span>
                    <span className={`hidden rounded px-1.5 py-0.5 text-[10px] font-medium sm:inline ${colors.badge}`}>
                      {colors.name}
                    </span>
                  </span>
                </summary>
                <ul className="space-y-1.5 px-4 pb-4 pl-11">
                  {section.items.map((item, index) => (
                    <li key={index} className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                      <CheckCircle className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${colors.text} opacity-60`} />
                      <span>{item.text}</span>
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
          {visibleSections.length === 0 && (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              No features match “{query}”. Try a broader term such as cost, cash, or export.
            </p>
          )}
        </div>

        <div className="border-t pt-4 text-center text-xs text-muted-foreground">
          Channel Calculator v12 · 22 tabs · 25 feature categories · Your data stays in this browser unless you export or share it.
        </div>
      </DialogContent>
    </Dialog>
  );
}
