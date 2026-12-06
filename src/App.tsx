import { lazy, Suspense, useState, useEffect, useCallback } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCalculator } from "@/hooks/useCalculator";
import { Header } from "@/components/Header";
import { SensitivityPanel } from "@/components/SensitivityPanel";
import { RecoveryDialog } from "@/components/RecoveryDialog";
import { ProductTab } from "@/components/tabs/ProductTab";
import { ChannelsTab } from "@/components/tabs/ChannelsTab";
import { CostsTab } from "@/components/tabs/CostsTab";
import { PackagingTab } from "@/components/tabs/PackagingTab";
import { TutorialWalkthrough } from "@/components/TutorialWalkthrough";
import { Toaster } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { buildShareUrl } from "@/lib/share";
import type { ShareLinkPreparation } from "@/lib/share";
import { ChevronRight } from "lucide-react";

const POTab = lazy(() => import("@/components/tabs/POTab").then((m) => ({ default: m.POTab })));
const CommissionsTab = lazy(() => import("@/components/tabs/CommissionsTab").then((m) => ({ default: m.CommissionsTab })));
const ThirdPartyTab = lazy(() => import("@/components/tabs/ThirdPartyTab").then((m) => ({ default: m.ThirdPartyTab })));
const ScenariosTab = lazy(() => import("@/components/tabs/ScenariosTab").then((m) => ({ default: m.ScenariosTab })));
const CompareTab = lazy(() => import("@/components/tabs/CompareTab").then((m) => ({ default: m.CompareTab })));
const CampaignsTab = lazy(() => import("@/components/tabs/CampaignsTab").then((m) => ({ default: m.CampaignsTab })));
const ExecutiveDashboard = lazy(() => import("@/components/tabs/ExecutiveDashboard").then((m) => ({ default: m.ExecutiveDashboard })));
const GoalSeekTab = lazy(() => import("@/components/tabs/GoalSeekTab").then((m) => ({ default: m.GoalSeekTab })));
const BatchWhatIfTab = lazy(() => import("@/components/tabs/BatchWhatIfTab").then((m) => ({ default: m.BatchWhatIfTab })));
const ChartsTab = lazy(() => import("@/components/tabs/ChartsTab").then((m) => ({ default: m.ChartsTab })));
const SubscriptionsTab = lazy(() => import("@/components/tabs/SubscriptionsTab").then((m) => ({ default: m.SubscriptionsTab })));
const SimulateTab = lazy(() => import("@/components/tabs/SimulateTab").then((m) => ({ default: m.SimulateTab })));
const CashFlowTab = lazy(() => import("@/components/tabs/CashFlowTab").then((m) => ({ default: m.CashFlowTab })));
const AffiliatesTab = lazy(() => import("@/components/tabs/AffiliatesTab").then((m) => ({ default: m.AffiliatesTab })));
const B2BSalesTab = lazy(() => import("@/components/tabs/B2BSalesTab").then((m) => ({ default: m.B2BSalesTab })));
const OverridesTab = lazy(() => import("@/components/tabs/OverridesTab").then((m) => ({ default: m.OverridesTab })));
const AuditLogTab = lazy(() => import("@/components/tabs/AuditLogTab").then((m) => ({ default: m.AuditLogTab })));
const MarketingTab = lazy(() => import("@/components/tabs/MarketingTab").then((m) => ({ default: m.MarketingTab })));
const ShippingEmployeesTab = lazy(() => import("@/components/tabs/ShippingEmployeesTab").then((m) => ({ default: m.ShippingEmployeesTab })));

const TAB_GROUPS = [
  {
    label: "Foundation",
    tabs: [
      { value: "product", label: "1 Product" },
      { value: "packaging", label: "2 Packaging" },
      { value: "costs", label: "3 Costs" },
    ],
  },
  {
    label: "Sales",
    tabs: [
      { value: "b2c", label: "4 B2C Sales" },
      { value: "b2b", label: "5 B2B Sales" },
    ],
  },
  {
    label: "Operations",
    tabs: [
      { value: "po", label: "6 Orders" },
      { value: "commissions", label: "7 Commissions" },
      { value: "thirdparty", label: "8 Third Party" },
      { value: "overrides", label: "9 Overrides" },
      { value: "charts", label: "10 Charts" },
    ],
  },
  {
    label: "Dashboard & Tools",
    tabs: [
      { value: "dashboard", label: "11 Dashboard" },
      { value: "goalseek", label: "12 Goal Seek" },
      { value: "batch", label: "13 Batch" },
    ],
  },
  {
    label: "Forecasting",
    tabs: [
      { value: "subscriptions", label: "14 Subscriptions" },
      { value: "cashflow", label: "15 Cash Flow" },
      { value: "campaigns", label: "16 Campaigns" },
    ],
  },
  {
    label: "Management",
    tabs: [
      { value: "scenarios", label: "17 Scenarios" },
      { value: "compare", label: "18 Compare" },
      { value: "auditlog", label: "19 Audit Log" },
    ],
  },
  {
    label: "Outsourceable",
    tabs: [
      { value: "marketing", label: "20 Marketing" },
      { value: "shipping", label: "21 Shipping" },
    ],
  },
  {
    label: "Action",
    tabs: [
      { value: "simulate", label: "● Simulate" },
    ],
  },
];

const ALL_TAB_VALUES = TAB_GROUPS.flatMap((g) => g.tabs.map((t) => t.value));

function App() {
  const calc = useCalculator();
  const [activeTab, setActiveTab] = useState("product");
  const [simulateOpen, setSimulateOpen] = useState(false);
  const [cashFlowWeekly, setCashFlowWeekly] = useState(false);

  const handleSimulateClick = () => {
    if (!calc.sensitivity.isActive) {
      calc.sensitivity.enable();
    }
    setSimulateOpen(true);
  };

  const handleApply = () => {
    const newState = calc.sensitivity.applyToModel();
    calc.updateState(newState);
  };

  const prepareShareUrl = (): ShareLinkPreparation => {
    if (typeof window === "undefined") return { url: null, hash: null, error: "unavailable" };
    const prepared = buildShareUrl(calc.state, window.location.href);
    if (prepared.url && window.location.hash !== prepared.hash) {
      window.history.replaceState(null, "", prepared.hash);
    }
    return prepared;
  };

  const handleTabChange = useCallback((value: string) => {
    setActiveTab(value);
    if (value === "simulate" && !calc.sensitivity.isActive) {
      calc.sensitivity.enable();
    }
  }, [calc.sensitivity]);

  const handleNextTab = useCallback(() => {
    const idx = ALL_TAB_VALUES.indexOf(activeTab);
    const next = ALL_TAB_VALUES[(idx + 1) % ALL_TAB_VALUES.length];
    handleTabChange(next);
  }, [activeTab, handleTabChange]);



  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          calc.redo();
        } else {
          calc.undo();
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        e.preventDefault();
        calc.redo();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [calc]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <Header
        onSaveScenario={calc.saveScenario}
        onReset={calc.resetAll}
        onPrepareShareUrl={prepareShareUrl}
        result={calc.result}
        unitSystem={calc.unitSystem}
        onToggleUnitSystem={calc.toggleUnitSystem}
        onSimulateClick={handleSimulateClick}
        onOpenTab={handleTabChange}
        onUndo={calc.undo}
        onRedo={calc.redo}
        canUndo={calc.canUndo}
        canRedo={calc.canRedo}
      />

      <RecoveryDialog
        open={calc.showRecovery}
        onRecover={calc.recoverState}
        onDismiss={calc.dismissRecovery}
      />

      {/* Floating Sensitivity Panel */}
      <SensitivityPanel
        baseState={calc.state}
        baseResult={calc.result}
        shadowState={calc.sensitivity.shadowState}
        shadowResult={calc.sensitivity.shadowResult}
        isOpen={simulateOpen}
        onOpenChange={(open) => {
          setSimulateOpen(open);
          if (!open) calc.sensitivity.disable();
        }}
        onUpdateSku={calc.sensitivity.updateSku}
        onUpdatePlan={calc.sensitivity.updatePlan}
        onUpdateGlobal={calc.sensitivity.updateShadow}
        onReset={calc.sensitivity.reset}
        onApply={handleApply}
      />

      <main className="mx-auto w-full max-w-[1600px] py-6 px-4 sm:px-6">
        {(calc.shareUrlTooLong || calc.persistenceError) && (
          <div className="mb-4 space-y-2" aria-live="polite">
            {calc.shareUrlTooLong && (
              <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                This scenario is too large for a reliable share URL. Your last valid link was preserved; save a scenario file or reduce the model before sharing.
              </div>
            )}
            {calc.persistenceError && (
              <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">
                {calc.persistenceError}
              </div>
            )}
          </div>
        )}
        <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6 !overflow-visible">
          {/* Compact Navigation — below 1280px */}
          <div className="flex items-center gap-2 xl:hidden">
              <label htmlFor="mobile-tab-select" className="sr-only">Current view</label>
              <select
                id="mobile-tab-select"
                aria-label="Current view"
                value={activeTab}
                onChange={(e) => handleTabChange(e.target.value)}
                className="flex-1 min-h-[44px] rounded-lg border bg-white dark:bg-slate-900 px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-ring"
                style={{ minHeight: 44 }}
              >
                {TAB_GROUPS.map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {group.tabs.map((tab) => (
                      <option key={tab.value} value={tab.value}>
                        {tab.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-[44px] px-3 shrink-0"
                onClick={handleNextTab}
                aria-label="Next view"
                title={`Next: ${(() => {
                  const idx = ALL_TAB_VALUES.indexOf(activeTab);
                  const nextVal = ALL_TAB_VALUES[(idx + 1) % ALL_TAB_VALUES.length];
                  const nextLabel = TAB_GROUPS.flatMap((g) => g.tabs).find((t) => t.value === nextVal)?.label ?? nextVal;
                  return nextLabel;
                })()}`}
              >
                Next <ChevronRight className="h-4 w-4 ml-0.5" />
              </Button>
          </div>

          {/* Desktop Tabs — two fixed grid rows at 1280px and above */}
          <TabsList aria-label="Core calculator and analysis tools" className="hidden xl:grid w-full max-w-full grid-cols-[0.95fr_1.15fr_0.8fr_1.1fr_1.1fr_0.95fr_1.35fr_1.2fr_1.05fr_0.85fr_1.2fr_1.05fr_0.85fr] h-auto gap-1 bg-transparent p-0 overflow-visible [&>button]:min-w-0 [&>button]:justify-center [&>button]:whitespace-nowrap [&>button]:text-center">
            {/* Group 1: Foundation — Blue */}
            <TabsTrigger value="product" className="bg-blue-100/70 text-blue-800 hover:bg-blue-200 data-[state=active]:!bg-blue-300 data-[state=active]:!text-blue-950 dark:bg-blue-900/30 dark:text-blue-200 dark:hover:bg-blue-800/50 dark:data-[state=active]:!bg-blue-700 dark:data-[state=active]:!text-blue-100 px-1 py-1.5 rounded-lg text-[11px] 2xl:text-sm font-medium transition-colors shadow-sm">
              <span className="text-xs mr-1 font-bold opacity-70">1</span>Product
            </TabsTrigger>
            <TabsTrigger value="packaging" className="bg-blue-100/70 text-blue-800 hover:bg-blue-200 data-[state=active]:!bg-blue-300 data-[state=active]:!text-blue-950 dark:bg-blue-900/30 dark:text-blue-200 dark:hover:bg-blue-800/50 dark:data-[state=active]:!bg-blue-700 dark:data-[state=active]:!text-blue-100 px-1 py-1.5 rounded-lg text-[11px] 2xl:text-sm font-medium transition-colors shadow-sm">
              <span className="text-xs mr-1 font-bold opacity-70">2</span>Packaging
            </TabsTrigger>
            <TabsTrigger value="costs" className="bg-blue-100/70 text-blue-800 hover:bg-blue-200 data-[state=active]:!bg-blue-300 data-[state=active]:!text-blue-950 dark:bg-blue-900/30 dark:text-blue-200 dark:hover:bg-blue-800/50 dark:data-[state=active]:!bg-blue-700 dark:data-[state=active]:!text-blue-100 px-1 py-1.5 rounded-lg text-[11px] 2xl:text-sm font-medium transition-colors shadow-sm">
              <span className="text-xs mr-1 font-bold opacity-70">3</span>Costs
            </TabsTrigger>

            <div className="w-px h-5 bg-border/40 mx-0.5 hidden" />

            {/* Group 2: B2C Sales — Indigo */}
            <TabsTrigger value="b2c" className="bg-indigo-100/70 text-indigo-800 hover:bg-indigo-200 data-[state=active]:!bg-indigo-300 data-[state=active]:!text-indigo-950 dark:bg-indigo-900/30 dark:text-indigo-200 dark:hover:bg-indigo-800/50 dark:data-[state=active]:!bg-indigo-700 dark:data-[state=active]:!text-indigo-100 px-1 py-1.5 rounded-lg text-[11px] 2xl:text-sm font-medium transition-colors shadow-sm">
              <span className="text-xs mr-1 font-bold opacity-70">4</span>B2C Sales
            </TabsTrigger>
            <TabsTrigger value="b2b" className="bg-teal-100/70 text-teal-800 hover:bg-teal-200 data-[state=active]:!bg-teal-300 data-[state=active]:!text-teal-950 dark:bg-teal-900/30 dark:text-teal-200 dark:hover:bg-teal-800/50 dark:data-[state=active]:!bg-teal-700 dark:data-[state=active]:!text-teal-100 px-1 py-1.5 rounded-lg text-[11px] 2xl:text-sm font-medium transition-colors shadow-sm">
              <span className="text-xs mr-1 font-bold opacity-70">5</span>B2B Sales
            </TabsTrigger>

            <div className="w-px h-5 bg-border/40 mx-0.5 hidden" />

            {/* Group 3: Operations — Emerald */}
            <TabsTrigger value="po" className="bg-emerald-100/70 text-emerald-800 hover:bg-emerald-200 data-[state=active]:!bg-emerald-300 data-[state=active]:!text-emerald-950 dark:bg-emerald-900/30 dark:text-emerald-200 dark:hover:bg-emerald-800/50 dark:data-[state=active]:!bg-emerald-700 dark:data-[state=active]:!text-emerald-100 px-1 py-1.5 rounded-lg text-[11px] 2xl:text-sm font-medium transition-colors shadow-sm">
              <span className="text-xs mr-1 font-bold opacity-70">6</span>Orders
            </TabsTrigger>
            <TabsTrigger value="commissions" className="bg-emerald-100/70 text-emerald-800 hover:bg-emerald-200 data-[state=active]:!bg-emerald-300 data-[state=active]:!text-emerald-950 dark:bg-emerald-900/30 dark:text-emerald-200 dark:hover:bg-emerald-800/50 dark:data-[state=active]:!bg-emerald-700 dark:data-[state=active]:!text-emerald-100 px-1 py-1.5 rounded-lg text-[11px] 2xl:text-sm font-medium transition-colors shadow-sm">
              <span className="text-xs mr-1 font-bold opacity-70">7</span>Commissions
            </TabsTrigger>
            <TabsTrigger value="thirdparty" className="bg-emerald-100/70 text-emerald-800 hover:bg-emerald-200 data-[state=active]:!bg-emerald-300 data-[state=active]:!text-emerald-950 dark:bg-emerald-900/30 dark:text-emerald-200 dark:hover:bg-emerald-800/50 dark:data-[state=active]:!bg-emerald-700 dark:data-[state=active]:!text-emerald-100 px-1 py-1.5 rounded-lg text-[11px] 2xl:text-sm font-medium transition-colors shadow-sm">
              <span className="text-xs mr-1 font-bold opacity-70">8</span>Third Party
            </TabsTrigger>
            <TabsTrigger value="overrides" className="bg-emerald-100/70 text-emerald-800 hover:bg-emerald-200 data-[state=active]:!bg-emerald-300 data-[state=active]:!text-emerald-950 dark:bg-emerald-900/30 dark:text-emerald-200 dark:hover:bg-emerald-800/50 dark:data-[state=active]:!bg-emerald-700 dark:data-[state=active]:!text-emerald-100 px-1 py-1.5 rounded-lg text-[11px] 2xl:text-sm font-medium transition-colors shadow-sm">
              <span className="text-xs mr-1 font-bold opacity-70">9</span>Overrides
            </TabsTrigger>
            <TabsTrigger value="charts" className="bg-emerald-100/70 text-emerald-800 hover:bg-emerald-200 data-[state=active]:!bg-emerald-300 data-[state=active]:!text-emerald-950 dark:bg-emerald-900/30 dark:text-emerald-200 dark:hover:bg-emerald-800/50 dark:data-[state=active]:!bg-emerald-700 dark:data-[state=active]:!text-emerald-100 px-1 py-1.5 rounded-lg text-[11px] 2xl:text-sm font-medium transition-colors shadow-sm">
              <span className="text-xs mr-1 font-bold opacity-70">10</span>Charts
            </TabsTrigger>

            <div className="w-px h-5 bg-border/40 mx-0.5 hidden" />

            {/* Group 4: Dashboard & Power Tools — Violet */}
            <TabsTrigger value="dashboard" className="bg-violet-100/70 text-violet-800 hover:bg-violet-200 data-[state=active]:!bg-violet-300 data-[state=active]:!text-violet-950 dark:bg-violet-900/30 dark:text-violet-200 dark:hover:bg-violet-800/50 dark:data-[state=active]:!bg-violet-700 dark:data-[state=active]:!text-violet-100 px-1 py-1.5 rounded-lg text-[11px] 2xl:text-sm font-medium transition-colors shadow-sm">
              <span className="text-xs mr-1 font-bold opacity-70">11</span>Dashboard
            </TabsTrigger>
            <TabsTrigger value="goalseek" className="bg-violet-100/70 text-violet-800 hover:bg-violet-200 data-[state=active]:!bg-violet-300 data-[state=active]:!text-violet-950 dark:bg-violet-900/30 dark:text-violet-200 dark:hover:bg-violet-800/50 dark:data-[state=active]:!bg-violet-700 dark:data-[state=active]:!text-violet-100 px-1 py-1.5 rounded-lg text-[11px] 2xl:text-sm font-medium transition-colors shadow-sm">
              <span className="text-xs mr-1 font-bold opacity-70">12</span>Goal Seek
            </TabsTrigger>
            <TabsTrigger value="batch" className="bg-violet-100/70 text-violet-800 hover:bg-violet-200 data-[state=active]:!bg-violet-300 data-[state=active]:!text-violet-950 dark:bg-violet-900/30 dark:text-violet-200 dark:hover:bg-violet-800/50 dark:data-[state=active]:!bg-violet-700 dark:data-[state=active]:!text-violet-100 px-1 py-1.5 rounded-lg text-[11px] 2xl:text-sm font-medium transition-colors shadow-sm">
              <span className="text-xs mr-1 font-bold opacity-70">13</span>Batch
            </TabsTrigger>
          </TabsList>

          <TabsList aria-label="Forecasting and management tools" className="hidden xl:grid w-full max-w-full grid-cols-[repeat(9,minmax(0,1fr))] h-auto gap-1 bg-transparent p-0 overflow-visible [&>button]:min-w-0 [&>button]:justify-center [&>button]:whitespace-nowrap [&>button]:text-center">
            {/* Group 5: Forecasting — Amber */}
            <TabsTrigger value="subscriptions" className="bg-amber-100/70 text-amber-800 hover:bg-amber-200 data-[state=active]:!bg-amber-300 data-[state=active]:!text-amber-950 dark:bg-amber-900/30 dark:text-amber-200 dark:hover:bg-amber-800/50 dark:data-[state=active]:!bg-amber-700 dark:data-[state=active]:!text-amber-100 px-1 py-1.5 rounded-lg text-[11px] 2xl:text-sm font-medium transition-colors shadow-sm">
              <span className="text-xs mr-1 font-bold opacity-70">14</span>Subscriptions
            </TabsTrigger>
            <TabsTrigger value="cashflow" className="bg-amber-100/70 text-amber-800 hover:bg-amber-200 data-[state=active]:!bg-amber-300 data-[state=active]:!text-amber-950 dark:bg-amber-900/30 dark:text-amber-200 dark:hover:bg-amber-800/50 dark:data-[state=active]:!bg-amber-700 dark:data-[state=active]:!text-amber-100 px-1 py-1.5 rounded-lg text-[11px] 2xl:text-sm font-medium transition-colors shadow-sm">
              <span className="text-xs mr-1 font-bold opacity-70">15</span>Cash Flow
            </TabsTrigger>
            <TabsTrigger value="campaigns" className="bg-amber-100/70 text-amber-800 hover:bg-amber-200 data-[state=active]:!bg-amber-300 data-[state=active]:!text-amber-950 dark:bg-amber-900/30 dark:text-amber-200 dark:hover:bg-amber-800/50 dark:data-[state=active]:!bg-amber-700 dark:data-[state=active]:!text-amber-100 px-1 py-1.5 rounded-lg text-[11px] 2xl:text-sm font-medium transition-colors shadow-sm">
              <span className="text-xs mr-1 font-bold opacity-70">16</span>Campaigns
            </TabsTrigger>

            <div className="w-px h-5 bg-border/40 mx-0.5 hidden" />

            {/* Group 6: Management — Slate */}
            <TabsTrigger value="scenarios" className="bg-slate-100/70 text-slate-800 hover:bg-slate-200 data-[state=active]:!bg-slate-300 data-[state=active]:!text-slate-950 dark:bg-slate-900/30 dark:text-slate-200 dark:hover:bg-slate-800/50 dark:data-[state=active]:!bg-slate-700 dark:data-[state=active]:!text-slate-100 px-1 py-1.5 rounded-lg text-[11px] 2xl:text-sm font-medium transition-colors shadow-sm">
              <span className="text-xs mr-1 font-bold opacity-70">17</span>Scenarios
            </TabsTrigger>
            <TabsTrigger value="compare" className="bg-slate-100/70 text-slate-800 hover:bg-slate-200 data-[state=active]:!bg-slate-300 data-[state=active]:!text-slate-950 dark:bg-slate-900/30 dark:text-slate-200 dark:hover:bg-slate-800/50 dark:data-[state=active]:!bg-slate-700 dark:data-[state=active]:!text-slate-100 px-1 py-1.5 rounded-lg text-[11px] 2xl:text-sm font-medium transition-colors shadow-sm">
              <span className="text-xs mr-1 font-bold opacity-70">18</span>Compare
            </TabsTrigger>
            <TabsTrigger value="auditlog" className="bg-slate-100/70 text-slate-800 hover:bg-slate-200 data-[state=active]:!bg-slate-300 data-[state=active]:!text-slate-950 dark:bg-slate-900/30 dark:text-slate-200 dark:hover:bg-slate-800/50 dark:data-[state=active]:!bg-slate-700 dark:data-[state=active]:!text-slate-100 px-1 py-1.5 rounded-lg text-[11px] 2xl:text-sm font-medium transition-colors shadow-sm">
              <span className="text-xs mr-1 font-bold opacity-70">19</span>Audit Log
            </TabsTrigger>

            <div className="w-px h-5 bg-border/40 mx-0.5 hidden" />

            {/* Group 7: Outsourceable Cost Centers */}
            <TabsTrigger value="marketing" className="bg-pink-100/70 text-pink-800 hover:bg-pink-200 data-[state=active]:!bg-pink-300 data-[state=active]:!text-pink-950 dark:bg-pink-900/30 dark:text-pink-200 dark:hover:bg-pink-800/50 dark:data-[state=active]:!bg-pink-700 dark:data-[state=active]:!text-pink-100 px-1 py-1.5 rounded-lg text-[11px] 2xl:text-sm font-medium transition-colors shadow-sm">
              <span className="text-xs mr-1 font-bold opacity-70">20</span>Marketing
            </TabsTrigger>
            <TabsTrigger value="shipping" className="bg-cyan-100/70 text-cyan-800 hover:bg-cyan-200 data-[state=active]:!bg-cyan-300 data-[state=active]:!text-cyan-950 dark:bg-cyan-900/30 dark:text-cyan-200 dark:hover:bg-cyan-800/50 dark:data-[state=active]:!bg-cyan-700 dark:data-[state=active]:!text-cyan-100 px-1 py-1.5 rounded-lg text-[11px] 2xl:text-sm font-medium transition-colors shadow-sm">
              <span className="text-xs mr-1 font-bold opacity-70">21</span>Shipping
            </TabsTrigger>

            <div className="w-px h-5 bg-border/40 mx-0.5 hidden" />

            {/* Simulate — Special Rose (Action Tab) */}
            <TabsTrigger value="simulate" className="bg-rose-100/70 text-rose-800 hover:bg-rose-200 data-[state=active]:!bg-rose-300 data-[state=active]:!text-rose-950 dark:bg-rose-900/30 dark:text-rose-200 dark:hover:bg-rose-800/50 dark:data-[state=active]:!bg-rose-700 dark:data-[state=active]:!text-rose-100 px-1 py-1.5 rounded-lg text-[11px] 2xl:text-sm font-medium transition-colors shadow-sm ring-1 ring-rose-300/50">
              <span className="text-xs mr-1 font-bold">●</span>Simulate
            </TabsTrigger>
          </TabsList>

          <Suspense fallback={<div role="status" className="rounded-lg border bg-background p-6 text-sm text-muted-foreground">Loading view…</div>}>
          <TabsContent value="product">
            <ProductTab
              state={calc.state}
              result={calc.result}
              addSKU={calc.addSKU}
              removeSKU={calc.removeSKU}
              updateSKU={calc.updateSKU}
              updateOrderQty={calc.updateOrderQty}
              addIngredient={calc.addIngredient}
              setIngredients={calc.setIngredients}
              updateIngredient={calc.updateIngredient}
              removeIngredient={calc.removeIngredient}
            />
          </TabsContent>

          <TabsContent value="b2c">
            <ChannelsTab
              state={calc.state}
              result={calc.result}
              updateState={calc.updateState}
              mode="b2c"
            />
            <div className="mt-6">
              <AffiliatesTab
                state={calc.state}
                result={calc.result}
                updateState={calc.updateState}
              />
            </div>
          </TabsContent>

          <TabsContent value="b2b">
            <B2BSalesTab
              state={calc.state}
              result={calc.result}
              updateState={calc.updateState}
            />
          </TabsContent>

          <TabsContent value="costs">
            <CostsTab
              state={calc.state}
              result={calc.result}
              addOverhead={calc.addOverhead}
              updateOverhead={calc.updateOverhead}
              removeOverhead={calc.removeOverhead}
              updateMonthlyVolume={calc.updateMonthlyVolume}
              updateState={calc.updateState}
            />
          </TabsContent>

          <TabsContent value="packaging">
            <PackagingTab
              skus={calc.state.skus}
              unitSystem={calc.unitSystem}
              skuPackagingCosts={calc.result.skuPackagingCosts}
              totalPackagingCostPerPack={calc.result.totalPackagingCostPerPack}
              totalPackagingWeightPerPack={calc.result.totalPackagingWeightPerPack}
              totalUnitWeightPerPack={calc.result.totalUnitWeightPerPack}
              addLayer={calc.addPackagingLayer}
              updateLayer={calc.updatePackagingLayer}
              removeLayer={calc.removePackagingLayer}
            />
          </TabsContent>

          <TabsContent value="po">
            <POTab result={calc.result} />
          </TabsContent>

          <TabsContent value="commissions">
            <CommissionsTab
              commissions={calc.commissions}
              result={calc.result}
              onAddVP={calc.addVP}
              onRemoveVP={calc.removeVP}
              onUpdateVP={calc.updateVP}
              onAddRSM={calc.addRSM}
              onRemoveRSM={calc.removeRSM}
              onUpdateRSM={calc.updateRSM}
              onAddSP={calc.addSP}
              onRemoveSP={calc.removeSP}
              onUpdateSP={calc.updateSP}
              onAddBonus={calc.addBonus}
              onUpdateBonus={calc.updateBonus as (spId: string, bonusId: string, patch: { metric?: string; thresh?: number; amt?: number }) => void}
              onRemoveBonus={calc.removeBonus}
              onUpdatePresident={calc.updatePresident}
            />
          </TabsContent>

          <TabsContent value="thirdparty">
            <ThirdPartyTab
              companies={calc.thirdPartyCompanies}
              updateCompany={calc.updateThirdParty}
              updateItem={calc.updateThirdPartyItem}
            />
          </TabsContent>

          <TabsContent value="overrides">
            <OverridesTab
              state={calc.state}
              result={calc.result}
              updateState={calc.updateState}
            />
          </TabsContent>

          <TabsContent value="charts">
            <ChartsTab state={calc.state} result={calc.result} />
          </TabsContent>

          <TabsContent value="dashboard">
            <ExecutiveDashboard state={calc.state} result={calc.result} />
          </TabsContent>

          <TabsContent value="goalseek">
            <GoalSeekTab state={calc.state} />
          </TabsContent>

          <TabsContent value="batch">
            <BatchWhatIfTab state={calc.state} />
          </TabsContent>

          <TabsContent value="subscriptions">
            <SubscriptionsTab
              skus={calc.state.skus}
              plans={calc.subscriptionPlans}
              summary={calc.result.subscriptionSummary}
              addPlan={calc.addSubscriptionPlan}
              updatePlan={calc.updateSubscriptionPlan}
              removePlan={calc.removeSubscriptionPlan}
              addItem={calc.addSubscriptionItem}
              updateItem={calc.updateSubscriptionItem}
              removeItem={calc.removeSubscriptionItem}
            />
          </TabsContent>

          <TabsContent value="cashflow">
            <CashFlowTab
              state={calc.state}
              result={calc.result}
              isWeekly={cashFlowWeekly}
              onToggleWeekly={() => setCashFlowWeekly((v) => !v)}
              updateState={calc.updateState}
            />
          </TabsContent>

          <TabsContent value="campaigns">
            <CampaignsTab
              campaigns={calc.state.campaigns}
              campaignImpact={calc.result.campaignImpact}
              baseRetailPrice={calc.result.retail.price}
              baseWholesalePrice={calc.result.wholesale.price}
              baseDistributorPrice={calc.result.distributor.price}
              baseVolume={calc.result.totalMonthlyVolume}
              onUpdate={(campaigns) => calc.updateState({ campaigns })}
            />
          </TabsContent>

          <TabsContent value="scenarios">
            <ScenariosTab
              scenarios={calc.scenarios}
              onLoad={calc.loadScenario}
              onDelete={calc.deleteScenario}
              onClear={calc.clearScenarios}
            />
          </TabsContent>

          <TabsContent value="compare">
            <CompareTab scenarios={calc.scenarios} />
          </TabsContent>

          <TabsContent value="auditlog">
            <AuditLogTab state={calc.state} updateState={calc.updateState} />
          </TabsContent>

          <TabsContent value="marketing">
            <MarketingTab
              state={calc.state}
              updateState={calc.updateState}
              marketingEmployees={calc.marketingEmployees}
              marketingExpenses={calc.marketingExpenses}
              addMarketingEmployee={calc.addMarketingEmployee}
              removeMarketingEmployee={calc.removeMarketingEmployee}
              updateMarketingEmployee={calc.updateMarketingEmployee}
              addMarketingExpense={calc.addMarketingExpense}
              removeMarketingExpense={calc.removeMarketingExpense}
              updateMarketingExpense={calc.updateMarketingExpense}
            />
          </TabsContent>

          <TabsContent value="shipping">
            <ShippingEmployeesTab
              state={calc.state}
              updateState={calc.updateState}
              shippingEmployees={calc.shippingEmployees}
              shippingMaterials={calc.shippingMaterials}
              addShippingEmployee={calc.addShippingEmployee}
              removeShippingEmployee={calc.removeShippingEmployee}
              updateShippingEmployee={calc.updateShippingEmployee}
              addShippingMaterial={calc.addShippingMaterial}
              removeShippingMaterial={calc.removeShippingMaterial}
              updateShippingMaterial={calc.updateShippingMaterial}
            />
          </TabsContent>

          <TabsContent value="simulate">
            <SimulateTab
              baseState={calc.state}
              baseResult={calc.result}
              shadowState={calc.sensitivity.shadowState}
              shadowResult={calc.sensitivity.shadowResult}
              onUpdateSku={calc.sensitivity.updateSku}
              onUpdatePlan={calc.sensitivity.updatePlan}
              onUpdateGlobal={calc.sensitivity.updateShadow}
              onReset={calc.sensitivity.reset}
              onApply={handleApply}
            />
          </TabsContent>
          </Suspense>
        </Tabs>
      </main>

      {/* First-time tutorial overlay */}
      <TutorialWalkthrough onOpenTab={handleTabChange} />
      <Toaster position="bottom-right" richColors closeButton />

      <footer className="border-t py-6 mt-8">
        <div className="container mx-auto px-4 sm:px-6 text-center text-xs text-muted-foreground">
          Channel Calculator v12 · You Choose What Is Active · Per-Pack Shipping · Tutorial · Flow Chart · CSV Import · Formula-driven
        </div>
      </footer>
    </div>
  );
}

export default App;
