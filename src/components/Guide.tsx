import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { BarChart3, BookOpen, Lightbulb, MousePointer, Sparkles, ShieldCheck, ClipboardList, ToggleLeft, Package, FileSpreadsheet, Save, ShoppingCart } from "lucide-react";
import { DependencyFlowChart } from "./DependencyFlowChart";
import { HelpWorkflow } from "@/components/HelpVisual";

export function Guide({ onOpenTab }: { onOpenTab?: (tab: string) => void }) {
  const [open, setOpen] = useState(false);
  const openTab = (tab: string) => {
    setOpen(false);
    onOpenTab?.(tab);
  };
  const scrollToSection = (id: string) => {
    const target = document.getElementById(id);
    if (target instanceof HTMLDetailsElement) target.open = true;
    requestAnimationFrame(() => target?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" title="Open the user guide" className="gap-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 shadow-sm">
          <BookOpen className="h-4 w-4 text-emerald-600" /> Guide
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto grid-cols-[minmax(0,1fr)] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-lg flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary" />
            User Guide
          </DialogTitle>
          <DialogDescription className="text-sm">
            Start with the essential workflow, then find detailed instructions for every calculator tab.
          </DialogDescription>
        </DialogHeader>

        <HelpWorkflow
          ariaLabel="Essential calculator workflow"
          onOpenTab={openTab}
          items={[
            { label: "Product", description: "Define items and ingredients", icon: Package, tab: "product" },
            { label: "Costs", description: "Choose channels and enter costs", icon: ShoppingCart, tab: "costs" },
            { label: "Dashboard", description: "Review results and warnings", icon: BarChart3, tab: "dashboard" },
            { label: "Scenarios", description: "Save and compare models", icon: Save, tab: "scenarios" },
          ]}
        />

        <nav aria-label="Guide sections" className="flex flex-wrap gap-1 rounded-lg border bg-muted/30 p-2 text-sm">
          <Button variant="link" size="sm" onClick={() => scrollToSection("guide-start")}>Start here</Button>
          <Button variant="link" size="sm" onClick={() => scrollToSection("guide-model-flow")}>How the model connects</Button>
          <Button variant="link" size="sm" onClick={() => scrollToSection("guide-tabs")}>All 22 tabs</Button>
          <Button variant="link" size="sm" onClick={() => scrollToSection("guide-checks")}>Checks and audit</Button>
          <Button variant="link" size="sm" onClick={() => scrollToSection("guide-tips")}>Quick tips</Button>
        </nav>

        <div id="guide-start" className="scroll-mt-4 space-y-4">

        {/* Color Legend */}
        <div className="mt-2 mb-4 p-3 rounded-lg border bg-gradient-to-r from-slate-50 to-white dark:from-slate-900 dark:to-slate-950">
          <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">Tab Color Guide</p>
          <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 sm:grid-cols-3">
            {[
              { label: "Foundation", cls: "bg-blue-100 text-blue-700 border-blue-200", tabs: "1-3" },
              { label: "B2C Sales", cls: "bg-indigo-100 text-indigo-700 border-indigo-200", tabs: "4" },
              { label: "B2B Sales", cls: "bg-teal-100 text-teal-700 border-teal-200", tabs: "5" },
              { label: "Operations", cls: "bg-emerald-100 text-emerald-700 border-emerald-200", tabs: "6-10" },
              { label: "Dashboard", cls: "bg-violet-100 text-violet-700 border-violet-200", tabs: "11-13" },
              { label: "Forecasting", cls: "bg-amber-100 text-amber-700 border-amber-200", tabs: "14-16" },
              { label: "Management", cls: "bg-slate-100 text-slate-700 border-slate-200", tabs: "17-19" },
              { label: "Marketing", cls: "bg-pink-100 text-pink-700 border-pink-200", tabs: "20" },
              { label: "Shipping", cls: "bg-cyan-100 text-cyan-700 border-cyan-200", tabs: "21" },
              { label: "Simulate", cls: "bg-rose-100 text-rose-700 border-rose-200", tabs: "●" },
            ].map((g) => (
              <span key={g.label} className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border ${g.cls}`}>
                <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60 shrink-0" />
                <span>{g.label}</span> <span className="opacity-60 font-normal shrink-0">({g.tabs})</span>
              </span>
            ))}
          </div>
        </div>

        {/* User-controlled active assumptions */}
        <div className="p-3 rounded-lg border bg-gradient-to-r from-amber-50 to-amber-100/30 dark:from-amber-950/20 dark:to-amber-900/10">
          <p className="text-xs font-semibold text-amber-800 mb-2 flex items-center gap-1.5">
            <ToggleLeft className="h-3.5 w-3.5" /> You Choose What Is Active
          </p>
          <p className="text-xs text-amber-700 leading-relaxed">
            <strong>Channels, subscriptions, and commissions start inactive.</strong> Enable only what your business uses.
            A sample product and example costs are included so you can explore immediately. Review and replace those
            sample values with your own assumptions before relying on the results.
          </p>
        </div>

        {/* Cost Per Pack Explained */}
        <div className="p-3 rounded-lg border bg-gradient-to-r from-blue-50 to-blue-100/30 dark:from-blue-950/20 dark:to-blue-900/10">
          <p className="text-xs font-semibold text-blue-800 mb-2 flex items-center gap-1.5">
            <Package className="h-3.5 w-3.5" /> Cost Per Pack — Not Per Shipment
          </p>
          <p className="text-xs text-blue-700 leading-relaxed">
            Shipping costs are shown as <strong>cost per PACK shipped</strong> — not per individual item, not per shipment/delivery.
            A &quot;pack&quot; is what your customer buys (e.g., a box of 10 units).
            Example: a $350 pallet containing 144 packs = <strong>$2.43/pack</strong>. The carrier invoices per pallet,
            but for margin analysis we divide by packs. Only Retail has a default ($2.50). Wholesale and Distributor <strong>must be defined by you</strong>.
          </p>
        </div>
        </div>

        {/* Dependency Flow Chart */}
        <details id="guide-model-flow" className="scroll-mt-4 rounded-lg border bg-card">
          <summary className="cursor-pointer p-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            How your model connects
          </summary>
          <div className="min-w-0 max-w-full px-2 pb-2">
            <DependencyFlowChart />
          </div>
        </details>

        {/* Bulk Import & Export Reference */}
        <div className="p-3 rounded-lg border bg-gradient-to-r from-sky-50 to-sky-100/30 dark:from-sky-950/20 dark:to-sky-900/10">
          <p className="text-xs font-semibold text-sky-800 mb-2 flex items-center gap-1.5">
            <FileSpreadsheet className="h-3.5 w-3.5" /> Bulk Import &amp; Export Reference
          </p>
          <p className="text-xs text-sky-700 leading-relaxed mb-2">
            Multiple tabs support CSV import (paste text or upload file) and CSV export. Use the <strong>Download Template</strong> button on any import card to see the exact column format. All imports include validation and preview before importing.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs text-sky-700">
            <span><strong>Product (Tab 1)</strong> — Import: ingredients CSV (name, mgPerUnit, costPerMg, supplierPaymentDays)</span>
            <span><strong>Marketing Employees</strong> — Import/Export: name, title, isHourly, salary, hourlyRate, hoursPerWeek</span>
            <span><strong>Marketing Expenses</strong> — Import/Export: category, name, amount, channelR, channelW, channelD</span>
            <span><strong>Shipping Employees</strong> — Import/Export: name, title, isHourly, salary, hourlyRate, hoursPerWeek, perItemBonus, perItemBonusEnabled</span>
            <span><strong>Shipping Materials</strong> — Import/Export: name, costPerPack</span>
            <span><strong>Scenarios (Tab 17)</strong> — Import/Export: .channelcalc files (full model state)</span>
          </div>
        </div>

        <details className="rounded-lg border bg-card p-3 text-xs">
          <summary className="cursor-pointer text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Common terms</summary>
          <dl className="mt-3 grid gap-3 sm:grid-cols-2">
            <div><dt className="font-semibold">SKU</dt><dd className="text-muted-foreground">Stock-keeping unit: one product or product variant in your model.</dd></div>
            <div><dt className="font-semibold">COGS</dt><dd className="text-muted-foreground">Cost of goods sold: the direct cost to produce the packs you sell.</dd></div>
            <div><dt className="font-semibold">MOQ</dt><dd className="text-muted-foreground">Minimum order quantity: the purchase volume required for a supplier price or discount.</dd></div>
            <div><dt className="font-semibold">MRR</dt><dd className="text-muted-foreground">Monthly recurring revenue from active subscriptions.</dd></div>
            <div><dt className="font-semibold">KPI</dt><dd className="text-muted-foreground">Key performance indicator: an important metric used to review the model.</dd></div>
            <div><dt className="font-semibold">Scenario</dt><dd className="text-muted-foreground">A saved version of your complete model, including its label and notes.</dd></div>
          </dl>
        </details>

        <div className="space-y-6 text-sm">
          <details id="guide-tabs" className="scroll-mt-4 rounded-lg border bg-card p-3">
            <summary className="cursor-pointer font-semibold text-base flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <MousePointer className="h-4 w-4 text-primary" />
              All 22 tabs · Step-by-step reference
            </summary>
            <p className="text-xs text-muted-foreground mb-3">
              Follow these steps in order to build a complete channel model. Each tab builds on the previous one.
            </p>
            <ol className="space-y-3 list-decimal list-inside">
              <li className="pl-1 border-l-2 border-l-blue-300">
                <span className="font-medium text-blue-700">Product (Tab 1)</span> — Add your SKUs with units-per-pack, units-per-case, and pricing. Add ingredients with mg-per-unit, cost-per-mg, and supplier payment terms. Use <strong>MOQ Pricing Tiers</strong> (amber tool card) to model volume discounts: "$0.70/mg at 1kg, $0.55/mg at 5kg". Use the <strong>CSV Bulk Import</strong> (blue tool card) to bulk-paste ingredients from a spreadsheet. The calculator auto-computes COGS per pack.
              </li>
              <li className="pl-1 border-l-2 border-l-blue-300">
                <span className="font-medium text-blue-700">Packaging (Tab 2)</span> — Define packaging layers per SKU (jar, bottle, label, box). Set unit cost and weight (grams) for each layer. Packaging weight is used for <strong>weight-based shipping rates</strong>.
              </li>
              <li className="pl-1 border-l-2 border-l-blue-300">
                <span className="font-medium text-blue-700">Costs (Tab 3)</span> — <strong>Foundation tab.</strong> Choose your channels (all start unchecked). Set discount percentages. Enter monthly overhead (rent, salaries, utilities). Toggle overhead per channel. Set monthly volumes per SKU. Per-Channel Shipping Costs card sets carrier costs per channel.
              </li>
              <li className="pl-1 border-l-2 border-l-blue-300">
                <span className="font-medium text-indigo-700">B2C Sales (Tab 4)</span> — <strong>Retail + Affiliates combined.</strong> Set retail price, shipping (flat rate or weight-based), and sales tax. Configure the Affiliate program (B2C referrals) — commission type, attribution model (first/last click), cookie duration, payout schedule. Only active when Retail is enabled.
              </li>
              <li className="pl-1 border-l-2 border-l-indigo-300">
                <span className="font-medium text-teal-700">B2B Sales (Tab 5)</span> — <strong>Wholesale + Distributor combined.</strong> Set wholesale and distributor discounts off retail price. Configure import duty for distributor channel. Empty-state warning when both B2B channels are off.
              </li>
              <li className="pl-1 border-l-2 border-l-emerald-300">
                <span className="font-medium text-emerald-700">PO (Tab 6)</span> — View purchase order projections. The calculator generates POs for raw materials and finished goods based on your production plan and ingredient lead times.
              </li>
              <li className="pl-1 border-l-2 border-l-emerald-300">
                <span className="font-medium text-emerald-700">Commissions (Tab 7)</span> — Configure sales commissions. Set commission % per channel and see the total commission impact on your operating profit.
              </li>
              <li className="pl-1 border-l-2 border-l-emerald-300">
                <span className="font-medium text-emerald-700">3rd Party (Tab 8)</span> — Add third-party logistics or service providers. Include their markup %, which gets added to your cost structure.
              </li>
              <li className="pl-1 border-l-2 border-l-emerald-300">
                <span className="font-medium text-emerald-700">Overrides (Tab 9)</span> — <strong>Named individual payments.</strong> A third payment system separate from Affiliates and Commissions. Create override entries with a name, percentage, gross/net basis, and channel selection (Retail, Wholesale, Distributor, Affiliate). Use for consultants, advisors, partners, or anyone who receives a revenue share. Each override shows its monthly impact. Enable/disable individually.
              </li>
              <li className="pl-1 border-l-2 border-l-emerald-300">
                <span className="font-medium text-emerald-700">Charts (Tab 10)</span> — Visual breakdown of your business. <strong>Sensitivity Tornado Chart</strong> shows which inputs most affect your blended margin (diverging bars for ±10% changes). Pie chart shows cost composition (ingredients, packaging, overhead, shipping). Bar chart compares gross profit across all three channels. Time-series charts appear in their respective tabs.
              </li>
              <li className="pl-1 border-l-2 border-l-violet-300">
                <span className="font-medium text-violet-700">Dashboard (Tab 11)</span> — One-screen "Mission Control". Starts with the <strong>Sanity Checks</strong> panel (rose red) that validates your model against 9 industry benchmarks. Below that, 10 live KPI cards with industry benchmark ranges and trend indicators. At the bottom, the <strong>Assumptions Audit Trail</strong> (slate gray) lists every assumption in your model. Use this for investor meetings or bank applications.
              </li>
              <li className="pl-1 border-l-2 border-l-violet-300">
                <span className="font-medium text-violet-700">Goal Seek (Tab 12)</span> — <strong className="text-violet-600">Power Tool</strong> (violet card). Work backward from a target. Select what you want to achieve (e.g., "$50 gross profit per pack"), pick which input to adjust (e.g., "Retail Price"), and the solver finds the exact value that hits your target using 30-iteration binary search. Supports 5 target metrics and 7 adjustable inputs including ingredient/packaging cost multipliers.
              </li>
              <li className="pl-1 border-l-2 border-l-violet-300">
                <span className="font-medium text-violet-700">Batch What-If (Tab 13)</span> — <strong className="text-violet-600">Power Tool</strong> (violet card). Test multiple values for a single input at once. Enter comma-separated values (e.g., "20, 25, 30, 35, 40" for retail price) and get a comparison table with gross profit, margin, break-even, COGS, and break-even packs for each value. Rows highlight green when profit improves vs. the previous row, red when it declines.
              </li>
              <li className="pl-1 border-l-2 border-l-amber-300">
                <span className="font-medium text-amber-700">Subscriptions (Tab 14)</span> — Model recurring revenue with subscription plans. Set monthly price, churn rate, and growth rate. See a 12-month projection of subscribers, MRR, and cumulative profit. Includes subscriber growth chart and revenue chart per plan. Toggle between monthly table view and mobile-friendly card view.
              </li>
              <li className="pl-1 border-l-2 border-l-amber-300">
                <span className="font-medium text-amber-700">Cash Flow (Tab 15)</span> — Profitability does not equal viability. This tab projects 12 months of cash inflows and outflows, including payment term delays (NET 30/60/90), ingredient PO lead times, and debt service. Use the <strong>Capital Expenditures</strong> card (orange) to model one-time investments. Use the <strong>Debt Service</strong> card (orange) for monthly loan payments. Toggle between Monthly and Weekly views. Includes a 12-month cash balance bar chart. Watch for the red warning cards if your balance drops below $5,000.
              </li>
              <li className="pl-1 border-l-2 border-l-amber-300">
                <span className="font-medium text-amber-700">Campaigns (Tab 16)</span> — Model time-boxed promotions like "Black Friday: 20% off for 2 weeks." Set discount %, duration, volume uplift %, and affected channels. The impact analysis shows Revenue At Risk, Margin Compression, and Net Annual Effect. If volume uplift outweighs the discount, net effect is green (positive). Includes before/during/after revenue comparison chart.
              </li>
              <li className="pl-1 border-l-2 border-l-slate-300">
                <span className="font-medium text-slate-700">Scenarios (Tab 17)</span> — Save your current model configuration with a label and an optional note/description. Load previously saved scenarios. Delete or clear all. Scenarios are saved in this browser and survive browser restarts. Each scenario captures your complete model. Notes help you remember the rationale behind each saved scenario.
              </li>
              <li className="pl-1 border-l-2 border-l-slate-300">
                <span className="font-medium text-slate-700">Compare (Tab 18)</span> — Load two saved scenarios side-by-side. Compare 13 key metrics (price, margin, break-even, volume, profit, shipping, COGS) with green/red delta indicators showing percentage change. Scenario notes appear in dropdowns and card headers for context. This is the fastest way to evaluate strategic decisions.
              </li>
              <li className="pl-1 border-l-2 border-l-slate-300">
                <span className="font-medium text-slate-700">Audit Log (Tab 19)</span> — A chronological change history that records every meaningful edit to your model with timestamp, category, field name, and old→new value diff. Filter by category (Product, Channels, Overrides, etc.) or search by field name. Shows 4 summary stats (total entries, categories touched, first/latest change). Clearable. This is the true audit trail — not a snapshot, but a chronological record of who changed what and when.
              </li>
              <li className="pl-1 border-l-2 border-l-emerald-300">
                <span className="font-medium text-emerald-700">Marketing (Tab 20)</span> — Add marketing staff with salary OR hourly rate (rate x hours/week x 52 / 12). Add channel-tied expenditures (Digital Ads, Trade Shows, Content, PR, Influencer) toggled per-channel. <strong>CSV import/export</strong> for employees and expenses.
              </li>
              <li className="pl-1 border-l-2 border-l-emerald-300">
                <span className="font-medium text-emerald-700">Shipping Employees (Tab 21)</span> — Add warehouse/shipping staff with salary OR hourly rate. Optional per-pack production bonus (paid on every pack shipped). Add shipping materials (boxes, tape, labels) with per-pack costs. <strong>CSV import/export</strong> for employees and materials.
              </li>
              <li className="pl-1 border-l-2 border-l-rose-300">
                <span className="font-medium text-rose-700">Simulate (Tab 22)</span> — Test draft changes with sliders without changing your actual model. Review the differences, then choose <strong>Apply</strong> to keep them or close the panel to discard them.
              </li>
            </ol>
          </details>

          <details id="guide-checks" className="scroll-mt-4 rounded-lg border bg-card p-3">
            <summary className="cursor-pointer font-semibold text-base flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <ShieldCheck className="h-4 w-4 text-rose-500" />
              Model Checks &amp; Validation
            </summary>
            <p className="text-xs text-muted-foreground mb-3 pl-3">
              The Dashboard starts with an automated Sanity Checks panel (rose red card) that validates your model against industry benchmarks and business logic in real-time.
            </p>
            <ul className="space-y-2 list-disc list-inside text-xs text-muted-foreground pl-3">
              <li className="pl-1"><strong className="text-foreground">COGS Ratio</strong> — Checks if COGS is 20-45% of retail price (supplement industry norm).</li>
              <li className="pl-1"><strong className="text-foreground">Blended Margin</strong> — Validates gross margin is within the 45-75% healthy range.</li>
              <li className="pl-1"><strong className="text-foreground">Break-Even Feasibility</strong> — Warns if break-even volume exceeds 2,000 packs/month.</li>
              <li className="pl-1"><strong className="text-foreground">Channel Profitability</strong> — Flags any channel with negative gross profit.</li>
              <li className="pl-1"><strong className="text-foreground">Subscription Churn</strong> — Compares churn rate against 3-12% industry range.</li>
              <li className="pl-1"><strong className="text-foreground">Cash Flow</strong> — Alerts when projected balance goes negative or below $5,000.</li>
              <li className="pl-1"><strong className="text-foreground">Campaign Net Effect</strong> — Warns if promotions reduce overall annual profit.</li>
              <li className="pl-1"><strong className="text-foreground">Overhead Ratio</strong> — Flags when overhead exceeds 25% of revenue.</li>
              <li className="pl-1"><strong className="text-foreground">Override Cost</strong> — Warns if override payments exceed 10% of total revenue.</li>
            </ul>
          </details>

          <details className="rounded-lg border bg-card p-3">
            <summary className="cursor-pointer font-semibold text-base flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <ClipboardList className="h-4 w-4 text-slate-500" />
              Assumptions Audit Trail
            </summary>
            <p className="text-xs text-muted-foreground mb-3 pl-3">
              The Dashboard includes a complete Assumptions Audit Trail (slate gray card) — every assumption in your model listed by category (Product, Ingredients, Packaging, Channels, Shipping, Overhead, Tax, Volume, Cash Flow, Subscriptions, Campaigns). Each row shows the assumption name, its current value, and its business impact. Use this for due diligence, investor meetings, or when handing off a model to another team member.
            </p>
          </details>

          <details className="rounded-lg border bg-card p-3">
            <summary className="cursor-pointer font-semibold text-base flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Sparkles className="h-4 w-4 text-primary" />
              Key Features
            </summary>
            <ul className="space-y-2 list-disc list-inside text-xs text-muted-foreground">
              <li className="pl-1">
                <strong className="text-foreground">Undo/Redo</strong> — 50-step history. Use Ctrl+Z to undo, Ctrl+Y to redo. The undo/redo buttons are in the header toolbar next to the Simulate button. Never lose work from accidental changes.
              </li>
              <li className="pl-1">
                <strong className="text-foreground">Auto-Save</strong> — Your session is automatically saved every 30 seconds in this browser. If you close the browser and return, a recovery dialog appears asking if you want to restore your unsaved work.
              </li>
              <li className="pl-1">
                <strong className="text-foreground">Quick Tour</strong> — A 3-screen orientation for new users. Choose <strong>Tour</strong> in the header to reopen it, or select <strong>Tutorial</strong> for the 5-step essential workflow.
              </li>
              <li className="pl-1">
                <strong className="text-foreground">Mobile Responsive</strong> — Tables automatically convert to card stacks on mobile devices. The app works on phones and tablets for use in warehouses or supplier meetings.
              </li>
              <li className="pl-1">
                <strong className="text-foreground">CSV Bulk Import</strong> — Paste a CSV of ingredients (name, mgPerUnit, costPerMg, supplierPaymentDays) in the Product tab to import 20 ingredients in 10 seconds instead of entering them one-by-one. Blue tool card with dashed border.
              </li>
              <li className="pl-1">
                <strong className="text-foreground">PDF Export</strong> — Click Export — Download PDF in the header to generate a branded pitch-deck one-pager with Executive Summary, Channel Profitability, Cost Structure, and Break-Even Analysis. Designed for investor meetings and bank loan applications.
              </li>
              <li className="pl-1">
                <strong className="text-foreground">Industry Benchmarks</strong> — KPI cards on the Dashboard display supplement industry benchmark ranges (e.g., "Industry: 45%-75%" for blended margin) so you can instantly compare your model against market norms.
              </li>
              <li className="pl-1">
                <strong className="text-foreground">Goal Seek Solver</strong> — Reverse-engineer the inputs needed to hit a target. Great for answering "What price do I need to charge to make $50/pack?" or "How much must I reduce ingredient cost to hit 60% margin?" Violet Power Tool card.
              </li>
              <li className="pl-1">
                <strong className="text-foreground">Batch What-If</strong> — Systematically test a range of values (5-10 price points, discount levels, or cost scenarios) in a single table to find the optimal configuration. Violet Power Tool card.
              </li>
              <li className="pl-1">
                <strong className="text-foreground">Sensitivity Tornado Chart</strong> — See at a glance which inputs have the biggest impact on your blended margin. The diverging bars show exactly how much margin changes when each input varies by ±10%.
              </li>
              <li className="pl-1">
                <strong className="text-foreground">Time-Series Charts</strong> — Cash Flow, Subscription Growth, and Campaign Impact all include visual charts showing trends over time. Spot problems before they become crises.
              </li>
              <li className="pl-1">
                <strong className="text-foreground">Color-Coded Tool Cards</strong> — Every advanced feature is organized in a visually distinct card with a category color: Blue (Import), Amber (Pricing), Sky (Shipping), Emerald (Tax), Orange (Cash Flow), Violet (Power Tools), Rose (Validation), Slate (Audit).
              </li>
            </ul>
          </details>

          <details id="guide-tips" className="scroll-mt-4 rounded-lg border bg-card p-3">
            <summary className="cursor-pointer font-semibold text-base flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Lightbulb className="h-4 w-4 text-primary" />
              Quick Tips
            </summary>
            <ul className="space-y-1.5 list-disc list-inside text-xs text-muted-foreground">
              <li className="pl-1">Hover over the <strong className="text-foreground">i</strong> icons next to labels for detailed tooltips on every input and metric.</li>
              <li className="pl-1">Use <strong className="text-foreground">mg</strong> toggle in the header to switch between milligram and ounce units.</li>
              <li className="pl-1"><strong className="text-foreground">Share</strong> button copies a URL with your full model encoded — anyone with the link sees your exact setup.</li>
              <li className="pl-1">The <strong className="text-foreground">Save</strong> button in the header saves scenarios in this browser on this device (and they survive a page refresh). Add notes to remember why you saved each scenario.</li>
              <li className="pl-1">Red alert cards in Cash Flow warn you when ending balance drops below $5,000.</li>
              <li className="pl-1">MOQ Pricing Tiers (amber card) auto-select the right cost-per-mg based on your total order volume.</li>
              <li className="pl-1">Enable Retail Weight-Based Shipping (sky card) to replace retail flat-rate shipping with carrier-like pricing by package weight. Wholesale and distributor keep their separate flat rates.</li>
              <li className="pl-1">Add Sales Tax and Import Duty (emerald card) in the B2C Sales and B2B Sales tabs to model regulatory costs per channel.</li>
              <li className="pl-1">The Simulate tab lets you test draft changes safely — your actual model is not changed until you click Apply.</li>
              <li className="pl-1">Use the Compare tab to evaluate strategic decisions by loading two scenarios side-by-side.</li>
              <li className="pl-1">Campaigns with high volume uplift (50%+) can produce positive net effects despite deep discounts.</li>
              <li className="pl-1">The Dashboard tab is your fastest way to check overall model health — Sanity Checks first, then 10 KPIs, then Audit Trail.</li>
              <li className="pl-1">All tables (Subscriptions, Cash Flow) render as card stacks on mobile for phone/tablet use.</li>
              <li className="pl-1">If you accidentally change something, use Ctrl+Z to undo up to 50 steps back.</li>
              <li className="pl-1">The PDF export includes a professional branded header — use it for investor decks and bank applications.</li>
              <li className="pl-1">Use Goal Seek (violet card, Tab 12) to reverse-calculate the exact price, discount, or cost needed to hit a target margin or profit.</li>
              <li className="pl-1">Use Batch What-If (violet card, Tab 13) to compare 5-10 scenarios at once and identify the optimal configuration.</li>
              <li className="pl-1">Check the Sanity Checks panel (rose card) on the Dashboard first — it catches problems you might miss.</li>
              <li className="pl-1">The Assumptions Audit Trail (slate card) is perfect for due diligence and handoffs — it lists every assumption in your model.</li>
            </ul>
          </details>
        </div>
      </DialogContent>
    </Dialog>
  );
}
