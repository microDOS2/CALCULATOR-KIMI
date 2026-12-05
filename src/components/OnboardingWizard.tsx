import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Calculator, Package, Store, BarChart3, Target, Table2, ShieldCheck, HelpCircle, ArrowRight, ArrowLeft, X, Wrench, ShoppingCart, ToggleLeft } from "lucide-react";

const WIZARD_KEY = "channel_calc_wizard_seen_v4";
const FLOW_KEY = "channel_calc_onboarding_flow_v1";
const FLOW_EVENT = "channel-calc-onboarding-flow";

type FlowStage = "none" | "wizard" | "tutorial" | "done";

const getFlowStage = (): FlowStage => {
  try {
    return (localStorage.getItem(FLOW_KEY) as FlowStage) || "none";
  } catch {
    return "none";
  }
};

const setFlowStage = (stage: FlowStage) => {
  try {
    localStorage.setItem(FLOW_KEY, stage);
    window.dispatchEvent(new CustomEvent(FLOW_EVENT, { detail: stage }));
  } catch {
    // Onboarding still works when browser storage is unavailable.
  }
};

// All 22 tabs with their visual styling matching the actual app
const allTabs = [
  { num: 1, label: "Product", color: "bg-blue-500", group: "Foundation" },
  { num: 2, label: "Pack", color: "bg-blue-500", group: "Foundation" },
  { num: 3, label: "Costs", color: "bg-blue-500", group: "Foundation" },
  { num: 4, label: "B2C", color: "bg-indigo-500", group: "B2C Sales" },
  { num: 5, label: "B2B", color: "bg-teal-500", group: "B2B Sales" },
  { num: 6, label: "Orders", color: "bg-emerald-500", group: "Operations" },
  { num: 7, label: "Comm", color: "bg-emerald-500", group: "Operations" },
  { num: 8, label: "3rd", color: "bg-emerald-500", group: "Operations" },
  { num: 9, label: "Over", color: "bg-emerald-500", group: "Operations" },
  { num: 10, label: "Charts", color: "bg-emerald-500", group: "Operations" },
  { num: 11, label: "Dash", color: "bg-violet-500", group: "Dashboard" },
  { num: 12, label: "Seek", color: "bg-violet-500", group: "Dashboard" },
  { num: 13, label: "Batch", color: "bg-violet-500", group: "Dashboard" },
  { num: 14, label: "Subs", color: "bg-amber-500", group: "Forecast" },
  { num: 15, label: "Cash", color: "bg-amber-500", group: "Forecast" },
  { num: 16, label: "Camp", color: "bg-amber-500", group: "Forecast" },
  { num: 17, label: "Scen", color: "bg-slate-500", group: "Manage" },
  { num: 18, label: "Comp", color: "bg-slate-500", group: "Manage" },
  { num: 19, label: "Audit", color: "bg-slate-500", group: "Manage" },
  { num: 20, label: "Mktg", color: "bg-pink-500", group: "Marketing" },
  { num: 21, label: "Ship", color: "bg-cyan-500", group: "Shipping" },
  { num: 22, label: "●", color: "bg-rose-500", group: "Simulate" },
];

// Which tabs to highlight for each wizard step
const stepTabHighlights: number[][] = [
  [], // Welcome - no tabs
  [3], // Step 1: Costs tab (channel toggles)
  [1, 2], // Step 2: Product + Packaging
  [3], // Step 3: Costs (prices, shipping, overhead)
  [3, 8, 16, 20, 21], // Step 4: Costs + optional tabs
  [4, 5, 10, 11], // Step 5: B2C + B2B + Charts + Dashboard
  [12, 13], // Step 6: Goal Seek + Batch
  [17, 18], // Step 7: Scenarios + Compare
  [11], // Step 8: Dashboard
  [14, 15, 20, 21], // Step 9: Subs + Cash Flow + optional
];

const tabColorLegend = [
  { label: "Foundation", cls: "bg-blue-200 text-blue-800", tabs: "1-3" },
  { label: "B2C Sales", cls: "bg-indigo-200 text-indigo-800", tabs: "4" },
  { label: "B2B Sales", cls: "bg-teal-200 text-teal-800", tabs: "5" },
  { label: "Operations", cls: "bg-emerald-200 text-emerald-800", tabs: "6-10" },
  { label: "Dashboard", cls: "bg-violet-200 text-violet-800", tabs: "11-13" },
  { label: "Forecasting", cls: "bg-amber-200 text-amber-800", tabs: "14-16" },
  { label: "Management", cls: "bg-slate-200 text-slate-800", tabs: "17-19" },
  { label: "Marketing", cls: "bg-pink-200 text-pink-800", tabs: "20" },
  { label: "Shipping", cls: "bg-cyan-200 text-cyan-800", tabs: "21" },
  { label: "Simulate", cls: "bg-rose-200 text-rose-800", tabs: "●" },
];

const steps = [
  {
    icon: Calculator,
    title: "Welcome to Channel Calculator",
    body: "This tool models your product's profitability across Retail, Wholesale, and Distributor channels. Sales channels start OFF by design — you consciously choose which to enable. A sample product (SKU-A) and example overhead are pre-filled so you can explore immediately, but every assumption is editable.",
  },
  {
    icon: ToggleLeft,
    title: "Step 1: Choose Your Channels (Blank Slate)",
    body: "All three channels start OFF by design. You must check at least one to begin: Retail (B2C — direct to consumers), Wholesale (B2B — sell to retailers), or Distributor (B2B — sell through middlemen). Go to the Costs tab (Tab 3, blue group) and check the channels you plan to use. Set discount percentages and per-channel shipping costs. You can toggle any channel on/off at any time.",
  },
  {
    icon: Package,
    title: "Step 2: Define Ingredients & Packaging",
    body: "In the Product tab (Tab 1, blue group), add your SKUs and ingredients with cost per mg. Use the CSV Bulk Import card to paste a spreadsheet of ingredients. Use the Volume Pricing Tiers card to set MOQ discounts. In the Packaging tab (Tab 2), add packaging layers per SKU (jar, bottle, label, box) with unit cost and weight. The calculator automatically computes COGS per pack.",
  },
  {
    icon: ShoppingCart,
    title: "Step 3: Set Prices, Shipping & Overhead",
    body: "In the Costs tab (Tab 3, blue group), set retail price, wholesale discount, and distributor discount. The Per-Channel Shipping card lets you set carrier costs per channel — Retail defaults to $2.50/pack, Wholesale and Distributor default to $0 (you must define them). IMPORTANT: Cost per PACK, not per shipment. Example: a $350 pallet with 144 packs = $2.43/pack. Enter monthly overhead and set volumes per SKU.",
  },
  {
    icon: Store,
    title: "Step 4: Add Operating Costs",
    body: "In the Costs tab, enter monthly overhead (rent, salaries, utilities) and set monthly volumes per SKU. Toggle overhead allocation per channel. Optional tabs: Marketing (Tab 20, salary/hourly employees + per-channel ad spend — CSV import/export), Shipping Employees (Tab 21, salary/hourly + per-pack bonus + materials — CSV import/export), Third Party services (Tab 8), or Campaigns (Tab 16). Use the blue CSV Import cards to bulk-upload employee rosters and expense lists.",
  },
  {
    icon: BarChart3,
    title: "Step 5: Analyze & Visualize",
    body: "The Charts tab shows a Sensitivity Tornado Chart (which inputs most affect margin), a cost breakdown pie chart, and channel profit comparison bars. The Dashboard (violet) shows KPIs, sanity checks against benchmarks, and a complete assumptions audit trail. Check the Guide tab for the interactive Dependency Flow Chart that shows how every component connects.",
  },
  {
    icon: Target,
    title: "Step 6: Optimize with Power Tools",
    body: "Goal Seek (Tab 12) — reverse-solve: pick a target, pick an adjustable input, solver finds the exact value. Batch What-If (Tab 13) — test 5-10 values at once with green/red profit indicators. These are the fastest ways to find optimal pricing.",
  },
  {
    icon: Table2,
    title: "Step 7: Compare & Save Scenarios",
    body: "Save model configurations as named scenarios with notes (Tab 17). Export scenarios as .channelcalc files to share or backup. Import .channelcalc files to restore a complete model state. Use the Compare tab (Tab 18) to load two scenarios side-by-side with 13 key metrics and green/red delta indicators.",
  },
  {
    icon: ShieldCheck,
    title: "Step 8: Validate & Audit",
    body: "The Dashboard starts with the Sanity Checks panel (9 industry benchmarks). Below: 10 live KPI cards with trend indicators. At the bottom: the Assumptions Audit Trail lists every assumption in your model with current values and business impact. Use this for investor meetings and due diligence.",
  },
  {
    icon: Wrench,
    title: "Step 9: Cash Flow & Advanced Tools",
    body: "The Cash Flow tab (Tab 15, amber) projects 12 months of inflows/outflows with payment term delays, lead times, and debt service. Capital Expenditures and Debt Service cards for modeling investments and loans. Subscription plans (Tab 14, start inactive) with churn/growth. Optional: Marketing (Tab 20, pink) and Shipping Employees (Tab 21, cyan) for advanced cost modeling. Remember: Ctrl+Z undoes up to 50 steps.",
  },
];

export function OnboardingWizard({ showLabel = false }: { showLabel?: boolean }) {
  const [open, setOpen] = useState(() => {
    try {
      const seen = localStorage.getItem(WIZARD_KEY);
      const flow = getFlowStage();
      return !seen && flow !== "tutorial" && flow !== "done";
    } catch {
      return false;
    }
  });
  const [step, setStep] = useState(0);

  const markSeen = () => {
    try {
      localStorage.setItem(WIZARD_KEY, "true");
    } catch {
      // The current walkthrough can still close without persistent storage.
    }
  };

  const handleNext = () => {
    if (step < steps.length - 1) {
      setStep(step + 1);
    } else {
      markSeen();
      setFlowStage("wizard");
      setOpen(false);
    }
  };

  const handleBack = () => {
    if (step > 0) setStep(step - 1);
  };

  const handleClose = () => {
    markSeen();
    setFlowStage("wizard");
    setOpen(false);
  };

  const handleReopen = () => {
    setStep(0);
    setFlowStage("none");
    setOpen(true);
  };

  const current = steps[step];
  const Icon = current.icon;

  return (
    <>
      {/* Floating help button */}
      <Button
        size="sm"
        variant="ghost"
        onClick={handleReopen}
        title="Open guided tour"
        className="gap-1 bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 shadow-sm"
      >
        <HelpCircle className="h-4 w-4 text-violet-600" />
        <span className={showLabel ? "inline" : "hidden sm:inline"}>{showLabel ? "Guided tour" : "?"}</span>
      </Button>

      <Dialog open={open} onOpenChange={(v) => { if (!v) handleClose(); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 rounded-lg bg-primary/10">
                <Icon className="h-6 w-6 text-primary" />
              </div>
              <DialogTitle className="text-lg">{current.title}</DialogTitle>
            </div>
            <DialogDescription className="text-sm leading-relaxed pt-1">
              {current.body}
            </DialogDescription>
          </DialogHeader>

          {/* Visual Tab Bar — shows all 22 tabs with relevant ones highlighted */}
          <div className="space-y-1.5">
            <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
              {step === 0 ? "App Layout — 22 Tabs" : `Relevant Tabs for Step ${step}`}
            </p>
            <div className="flex flex-wrap gap-[3px]">
              {allTabs.map((t) => {
                const isHighlighted = stepTabHighlights[step]?.includes(t.num);
                return (
                  <div
                    key={t.num}
                    className={`relative flex flex-col items-center gap-[1px] transition-all ${
                      isHighlighted ? "scale-110 z-10" : "opacity-40 scale-95"
                    }`}
                    title={`Tab ${t.num}: ${t.label} (${t.group})`}
                  >
                    <div className={`w-6 h-5 rounded-[3px] ${t.color} flex items-center justify-center shadow-sm`}>
                      <span className="text-[7px] font-bold text-white leading-none">{t.num}</span>
                    </div>
                    <span className={`text-[6px] font-medium leading-none ${isHighlighted ? "text-foreground" : "text-muted-foreground"}`}>
                      {t.label}
                    </span>
                    {isHighlighted && (
                      <div className="absolute -bottom-1 w-1 h-1 rounded-full bg-primary" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Color legend bar */}
          <div className="flex flex-wrap gap-1.5 pt-2 pb-1">
            {tabColorLegend.map((c) => (
              <span key={c.label} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${c.cls}`}>
                {c.label} <span className="opacity-60">{c.tabs}</span>
              </span>
            ))}
          </div>

          {/* Step indicator */}
          <div className="flex items-center gap-1 pt-2">
            {steps.map((_, i) => (
              <div
                key={i}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  i === step ? "bg-primary" : i < step ? "bg-primary/40" : "bg-muted"
                }`}
              />
            ))}
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-2 pt-2">
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={handleBack} disabled={step === 0} size="sm">
                <ArrowLeft className="h-4 w-4 mr-1" /> Back
              </Button>
              <Button onClick={handleNext} size="sm">
                {step === steps.length - 1 ? (
                  <>Get Started <X className="h-4 w-4 ml-1" /></>
                ) : (
                  <>Next <ArrowRight className="h-4 w-4 ml-1" /></>
                )}
              </Button>
            </div>
            <Button variant="ghost" size="sm" onClick={handleClose}>
              Skip Tour
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}