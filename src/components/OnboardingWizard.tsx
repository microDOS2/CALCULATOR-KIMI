import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  ArrowLeft, ArrowRight, BarChart3, Calculator, CheckCircle, Compass,
  GraduationCap, HelpCircle, Package, Play, Save, ShoppingCart,
} from "lucide-react";
import { HelpWorkflow } from "@/components/HelpVisual";

const WIZARD_KEY = "channel_calc_wizard_seen_v4";
const START_TUTORIAL_EVENT = "channel-calc-start-tutorial";

const quickSteps = [
  {
    icon: Package,
    title: "Build your model",
    body: "Start with a product, its ingredients, and its packaging. Then use Costs to choose sales channels, set prices, and enter shipping and overhead. Sample values are included for exploration; replace them with your own assumptions.",
  },
  {
    icon: BarChart3,
    title: "Review and save your results",
    body: "Dashboard brings together key metrics, warnings, and model assumptions. Save named scenarios as you compare options, and use Share or Export when you want to send the model to someone else.",
  },
];

export function OnboardingWizard({
  showLabel = false,
  onOpenTab,
}: {
  showLabel?: boolean;
  onOpenTab?: (tab: string) => void;
}) {
  const [open, setOpen] = useState(() => {
    try {
      return !localStorage.getItem(WIZARD_KEY);
    } catch {
      return false;
    }
  });
  const [step, setStep] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);

  const goToStep = (nextStep: number) => {
    setStep(nextStep);
    requestAnimationFrame(() => dialogRef.current?.scrollTo({ top: 0 }));
  };

  const markSeen = () => {
    try {
      localStorage.setItem(WIZARD_KEY, "true");
    } catch {
      // The tour can still close when browser storage is unavailable.
    }
  };

  const handleClose = () => {
    markSeen();
    setOpen(false);
  };

  const handleReopen = () => {
    setStep(0);
    setOpen(true);
  };

  const startTutorial = () => {
    markSeen();
    setOpen(false);
    window.dispatchEvent(new CustomEvent(START_TUTORIAL_EVENT));
  };

  const openTab = (tab: string) => {
    handleClose();
    onOpenTab?.(tab);
  };

  const current = quickSteps[step - 1];
  const CurrentIcon = current?.icon ?? Calculator;

  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        onClick={handleReopen}
        title="Open guided tour"
        aria-label="Open quick tour"
        className="gap-1 bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 shadow-sm"
      >
        <HelpCircle className="h-4 w-4 text-violet-600" />
        <span className={showLabel ? "inline" : "hidden sm:inline"}>{showLabel ? "Quick tour" : "Tour"}</span>
      </Button>

      <Dialog open={open} onOpenChange={(value) => { if (!value) handleClose(); }}>
        <DialogContent ref={dialogRef} className="max-h-[calc(100dvh-2rem)] overflow-y-auto grid-cols-[minmax(0,1fr)] sm:max-w-xl">
          {step === 0 ? (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-primary/10 p-2">
                    <Calculator className="h-6 w-6 text-primary" />
                  </div>
                  <DialogTitle className="text-xl">Welcome to Channel Calculator</DialogTitle>
                </div>
                <DialogDescription className="text-sm leading-relaxed">
                  Model product profitability across Retail, Wholesale, and Distributor channels. Choose how you would like to start.
                </DialogDescription>
              </DialogHeader>

              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm leading-relaxed text-amber-900">
                <strong>You choose what is active.</strong> Channels, subscriptions, and commissions start inactive. A sample product and example costs are included so you can explore immediately.
              </div>

              <div className="grid gap-2 sm:grid-cols-3">
                <Button onClick={() => goToStep(1)} className="h-auto flex-col items-start gap-1 whitespace-normal px-4 py-3 text-left">
                  <span className="flex items-center gap-2 font-semibold"><Play className="h-4 w-4" /> Quick overview</span>
                  <span className="text-xs font-normal opacity-90">3 screens · about 1 minute</span>
                </Button>
                <Button variant="outline" onClick={startTutorial} className="h-auto flex-col items-start gap-1 whitespace-normal px-4 py-3 text-left">
                  <span className="flex items-center gap-2 font-semibold"><GraduationCap className="h-4 w-4" /> Step-by-step example</span>
                  <span className="text-xs font-normal text-muted-foreground">5 essential steps</span>
                </Button>
                <Button variant="ghost" onClick={handleClose} className="h-auto flex-col items-start gap-1 whitespace-normal px-4 py-3 text-left">
                  <span className="flex items-center gap-2 font-semibold"><Compass className="h-4 w-4" /> Explore on my own</span>
                  <span className="text-xs font-normal text-muted-foreground">Open the calculator now</span>
                </Button>
              </div>

              <HelpWorkflow
                ariaLabel="Main calculator workflow"
                onOpenTab={openTab}
                items={[
                  { label: "Product", description: "Ingredients and pricing", icon: Package, tab: "product" },
                  { label: "Costs", description: "Channels and operating costs", icon: ShoppingCart, tab: "costs" },
                  { label: "Dashboard", description: "Results and warnings", icon: BarChart3, tab: "dashboard" },
                  { label: "Scenarios", description: "Save and compare options", icon: Save, tab: "scenarios" },
                ]}
              />
            </>
          ) : (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-primary/10 p-2">
                    <CurrentIcon className="h-6 w-6 text-primary" />
                  </div>
                  <DialogTitle className="text-lg">{current.title}</DialogTitle>
                </div>
                <DialogDescription>
                  Quick tour · Screen {step + 1} of 3
                </DialogDescription>
              </DialogHeader>

              <p className="text-sm leading-relaxed text-muted-foreground">{current.body}</p>

              {step === 1 ? (
                <HelpWorkflow
                  onOpenTab={openTab}
                  items={[
                    { label: "Product", description: "Add items, ingredients, and retail prices", icon: Package, tab: "product" },
                    { label: "Costs", description: "Choose channels and enter costs", icon: ShoppingCart, tab: "costs" },
                  ]}
                />
              ) : (
                <HelpWorkflow
                  onOpenTab={openTab}
                  items={[
                    { label: "Dashboard", description: "Review metrics and model checks", icon: BarChart3, tab: "dashboard" },
                    { label: "Scenarios", description: "Save, label, and compare models", icon: Save, tab: "scenarios" },
                  ]}
                />
              )}

              <div className="flex items-center gap-1" aria-hidden="true">
                {[0, 1, 2].map((index) => (
                  <div key={index} className={`h-1.5 flex-1 rounded-full ${index <= step ? "bg-primary" : "bg-muted"}`} />
                ))}
              </div>

              <DialogFooter className="sticky bottom-0 z-10 flex-row items-center justify-between border-t bg-background pt-3">
                <div className="flex items-center gap-2">
                  <Button variant="outline" onClick={() => goToStep(step - 1)} size="sm">
                    <ArrowLeft className="mr-1 h-4 w-4" /> Back
                  </Button>
                  <Button onClick={() => step < 2 ? goToStep(step + 1) : handleClose()} size="sm">
                    {step < 2 ? <><ArrowRight className="mr-1 h-4 w-4" /> Next</> : <><CheckCircle className="mr-1 h-4 w-4" /> Get started</>}
                  </Button>
                </div>
                <Button variant="ghost" size="sm" onClick={handleClose}>Exit tour</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
