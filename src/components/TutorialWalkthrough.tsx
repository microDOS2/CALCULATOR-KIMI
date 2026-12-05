import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  ArrowLeft, ArrowRight, BarChart3, CheckCircle, GraduationCap, LineChart,
  Package, Save, ShoppingCart, Target, Truck, Users,
} from "lucide-react";
import { HelpWorkflow, type HelpWorkflowItem } from "@/components/HelpVisual";

const START_TUTORIAL_EVENT = "channel-calc-start-tutorial";

interface TutorialStep {
  icon: typeof GraduationCap;
  title: string;
  description: string;
  points: string[];
  note: string;
  visuals: HelpWorkflowItem[];
}

const steps: TutorialStep[] = [
  {
    icon: Package,
    title: "Define your product and packaging",
    description: "Start with what you sell and what it costs to make one pack.",
    points: [
      "In Product, name your item and enter units per pack, retail price, ingredients, and ingredient costs.",
      "In Packaging, add the jar, bottle, label, box, or other layers used for each pack.",
      "The calculator combines these inputs into cost of goods sold (COGS) per pack.",
    ],
    note: "A sample product is included. Replace its values with your own assumptions before relying on the results.",
    visuals: [
      { label: "Product", description: "Items, ingredients, and prices", icon: Package, tab: "product" },
      { label: "Packaging", description: "Packaging cost and weight", icon: Package, tab: "packaging" },
    ],
  },
  {
    icon: ShoppingCart,
    title: "Choose channels and set prices",
    description: "Activate only the sales channels you intend to use.",
    points: [
      "Retail sells directly to consumers at your retail price.",
      "Wholesale sells to retailers at a discount; Distributor uses a deeper discount for a middleman.",
      "Use Costs to enable channels and set discount percentages. Review detailed channel settings in B2C Sales and B2B Sales.",
    ],
    note: "All channels start inactive, so your model will not include a channel until you choose it.",
    visuals: [
      { label: "Costs", description: "Enable channels and discounts", icon: ShoppingCart, tab: "costs" },
      { label: "B2C Sales", description: "Retail and affiliate settings", icon: Users, tab: "b2c" },
      { label: "B2B Sales", description: "Wholesale and distributor settings", icon: Users, tab: "b2b" },
    ],
  },
  {
    icon: Truck,
    title: "Add shipping, overhead, and volume",
    description: "Enter the operating assumptions that turn product cost into a useful business model.",
    points: [
      "Enter shipping as cost per pack, not cost per shipment. A $350 pallet with 144 packs costs about $2.43 per pack.",
      "Add monthly overhead such as rent, salaries, and utilities, then choose which channels carry it.",
      "Enter expected monthly volume for each product so the calculator can allocate costs and estimate profit.",
    ],
    note: "Only Retail has a sample shipping value. Define Wholesale and Distributor shipping for your own operation.",
    visuals: [
      { label: "Costs", description: "Shipping, overhead, and monthly volume", icon: Truck, tab: "costs" },
    ],
  },
  {
    icon: BarChart3,
    title: "Review results and warnings",
    description: "Use the results to test whether the model is profitable and whether the assumptions make sense.",
    points: [
      "Dashboard summarizes key metrics, model checks, and the assumptions behind the result.",
      "Charts shows cost composition, channel comparisons, and which inputs most affect margin.",
      "Goal Seek works backward from a target, such as finding the price needed for a desired profit.",
    ],
    note: "Treat model checks as prompts to review your assumptions, not as proof that the business will succeed.",
    visuals: [
      { label: "Dashboard", description: "Metrics, checks, and assumptions", icon: BarChart3, tab: "dashboard" },
      { label: "Charts", description: "Cost and sensitivity visuals", icon: LineChart, tab: "charts" },
      { label: "Goal Seek", description: "Solve for a target", icon: Target, tab: "goalseek" },
    ],
  },
  {
    icon: Save,
    title: "Save, compare, and share your work",
    description: "Keep useful versions of your model so you can return to them and compare decisions.",
    points: [
      "Add a label and optional notes, then use Save to store a scenario in this browser.",
      "Use Scenarios to export a .channelcalc backup, or Compare to review two saved scenarios side by side.",
      "Use Share to copy a link containing the current model, or Export for CSV, PDF, and Excel files.",
    ],
    note: "Browser-saved scenarios are local to this device. Export a scenario file when you need a portable backup.",
    visuals: [
      { label: "Scenarios", description: "Save, restore, and export models", icon: Save, tab: "scenarios" },
      { label: "Compare", description: "Review two scenarios side by side", icon: BarChart3, tab: "compare" },
    ],
  },
];

function TutorialDialog({
  open,
  onClose,
  onOpenTab,
}: {
  open: boolean;
  onClose: () => void;
  onOpenTab?: (tab: string) => void;
}) {
  const [step, setStep] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);

  const goToStep = (nextStep: number) => {
    setStep(nextStep);
    requestAnimationFrame(() => dialogRef.current?.scrollTo({ top: 0 }));
  };
  const close = () => {
    setStep(0);
    onClose();
  };
  const current = steps[step];
  const CurrentIcon = current.icon;
  const openTab = (tab: string) => {
    close();
    onOpenTab?.(tab);
  };

  return (
    <Dialog open={open} onOpenChange={(value) => { if (!value) close(); }}>
      <DialogContent ref={dialogRef} className="max-h-[calc(100dvh-2rem)] overflow-y-auto grid-cols-[minmax(0,1fr)] sm:max-w-xl">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-primary/10 p-2">
              <CurrentIcon className="h-5 w-5 text-primary" />
            </div>
            <DialogTitle className="text-lg">{current.title}</DialogTitle>
          </div>
          <DialogDescription>Step {step + 1} of {steps.length} · Essential workflow</DialogDescription>
        </DialogHeader>

        <p className="text-sm leading-relaxed">{current.description}</p>
        <ul className="space-y-2 text-sm leading-relaxed text-muted-foreground">
          {current.points.map((point) => (
            <li key={point} className="flex items-start gap-2">
              <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>{point}</span>
            </li>
          ))}
        </ul>

        <HelpWorkflow items={current.visuals} onOpenTab={openTab} ariaLabel={`Tabs for ${current.title}`} />

        <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs leading-relaxed text-blue-900">
          {current.note}
        </div>

        <div className="flex items-center gap-1" aria-hidden="true">
          {steps.map((_, index) => (
            <div key={index} className={`h-1.5 flex-1 rounded-full ${index <= step ? "bg-primary" : "bg-muted"}`} />
          ))}
        </div>

        <DialogFooter className="sticky bottom-0 z-10 flex-row items-center justify-between border-t bg-background pt-3">
          <Button variant="ghost" size="sm" onClick={close}>Exit tutorial</Button>
          <div className="flex items-center gap-2">
            {step > 0 && (
              <Button size="sm" variant="outline" onClick={() => goToStep(step - 1)}>
                <ArrowLeft className="mr-1 h-4 w-4" /> Back
              </Button>
            )}
            {step < steps.length - 1 ? (
              <Button size="sm" onClick={() => goToStep(step + 1)}>
                Next <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            ) : (
              <Button size="sm" onClick={close}>
                <CheckCircle className="mr-1 h-4 w-4" /> Done
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function TutorialWalkthrough({ onOpenTab }: { onOpenTab?: (tab: string) => void }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const startTutorial = () => setOpen(true);
    window.addEventListener(START_TUTORIAL_EVENT, startTutorial);
    return () => window.removeEventListener(START_TUTORIAL_EVENT, startTutorial);
  }, []);

  return <TutorialDialog open={open} onClose={() => setOpen(false)} onOpenTab={onOpenTab} />;
}

export function TutorialButton({ onOpenTab }: { onOpenTab?: (tab: string) => void }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        className="gap-1 border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100"
        onClick={() => setOpen(true)}
        title="Open the 5-step tutorial"
      >
        <GraduationCap className="h-4 w-4" /> Tutorial
      </Button>
      <TutorialDialog open={open} onClose={() => setOpen(false)} onOpenTab={onOpenTab} />
    </>
  );
}
