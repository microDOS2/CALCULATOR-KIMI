import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Calculator, Download, FileSpreadsheet, FileText, Menu, Redo, RotateCcw, Save, Share2, Scale, TrendingUp, Undo, X } from "lucide-react";
import type { CalculationResult } from "@/types/calculator";
import type { ShareLinkPreparation } from "@/lib/share";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Guide } from "@/components/Guide";
import { OnboardingWizard } from "@/components/OnboardingWizard";
import { FeatureList } from "@/components/FeatureList";
import { TutorialButton } from "@/components/TutorialWalkthrough";
import { FieldHelp } from "@/components/InfoTooltip";

interface HeaderProps {
  onSaveScenario: (label: string, note?: string) => { success: boolean; message?: string };
  onReset: () => void;
  onPrepareShareUrl: () => ShareLinkPreparation;
  result: CalculationResult;
  unitSystem: 'mg' | 'oz';
  onToggleUnitSystem: () => void;
  onSimulateClick: () => void;
  onOpenTab: (tab: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

export function Header({ onSaveScenario, onReset, onPrepareShareUrl, result, unitSystem, onToggleUnitSystem, onSimulateClick, onOpenTab, onUndo, onRedo, canUndo, canRedo }: HeaderProps) {
  const [label, setLabel] = useState("");
  const [note, setNote] = useState("");
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [sharePending, setSharePending] = useState(false);
  const [manualShareUrl, setManualShareUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const shareLinkInputRef = useRef<HTMLInputElement>(null);

  const handleSaveScenario = () => {
    if (saving) return;
    setSaving(true);
    const result = onSaveScenario(label, note);
    if (!result.success) {
      toast.warning(result.message || "Could not save scenario");
    } else {
      toast.success("Scenario saved");
      setLabel("");
      setNote("");
    }
    setMobileToolsOpen(false);
    setTimeout(() => setSaving(false), 800);
  };

  const handleShare = async () => {
    setSharePending(true);
    try {
      const prepared = onPrepareShareUrl();
      if (prepared.error) {
        toast.error(
          prepared.error === "too-long" ? "Scenario too large for a share link" : "Could not create a share link",
          { description: "Save a scenario file instead, or reduce the model and try again." },
        );
        return;
      }

      if (!navigator.clipboard?.writeText) throw new Error("Clipboard access is unavailable");
      await navigator.clipboard.writeText(prepared.url);
      toast.success("Share link copied", { description: "The link contains your current model." });
    } catch {
      const prepared = onPrepareShareUrl();
      if (prepared.url) setManualShareUrl(prepared.url);
    } finally {
      setSharePending(false);
    }
  };

  const selectShareLink = () => {
    shareLinkInputRef.current?.focus();
    shareLinkInputRef.current?.select();
  };

  const handleExport = async (format: "csv" | "pdf" | "excel") => {
    const exporters = await import("@/lib/export");
    if (format === "csv") exporters.exportResultCSV(result, label);
    if (format === "pdf") exporters.exportPDF(result, label);
    if (format === "excel") exporters.exportExcel(result, label);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      {/* Top row: branding + main actions */}
      <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 flex h-14 items-center justify-between gap-3 sm:h-auto sm:min-h-14 sm:flex-col sm:items-stretch sm:justify-center sm:gap-3 sm:py-3">
        <div className="flex items-center gap-3 shrink-0 sm:w-full">
          <Button
            size="sm"
            variant="ghost"
            className="sm:hidden h-8 w-8 p-0"
            aria-label="Help and scenario details"
            title="Help and scenario details"
            aria-expanded={mobileToolsOpen}
            aria-controls="mobile-header-tools"
            onClick={() => setMobileToolsOpen((open) => !open)}
          >
            {mobileToolsOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
          <Calculator className="hidden sm:block h-5 w-5" />
          <h1 className="text-lg font-semibold tracking-tight hidden sm:block">Channel Calculator</h1>
          <span className="hidden lg:inline text-xs text-muted-foreground">v12</span>
          <div className="hidden sm:flex items-center gap-1 shrink-0 sm:ml-auto">
            <TutorialButton onOpenTab={onOpenTab} />
            <FeatureList onOpenTab={onOpenTab} />
            <Guide onOpenTab={onOpenTab} />
            <OnboardingWizard onOpenTab={onOpenTab} />
          </div>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 flex-1 justify-end min-w-0 sm:w-full sm:flex-wrap sm:justify-start">
          <div className="hidden sm:inline-flex items-center shrink-0">
            <Button size="sm" onClick={onSimulateClick} className="h-8 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-300 hover:border-amber-400 font-medium shadow-sm">
              <TrendingUp className="h-4 w-4 mr-1 text-amber-600" /> <span className="hidden sm:inline">Simulate</span>
            </Button>
            <FieldHelp
              label="Simulate"
              meaning="Run a full simulation with current inputs. Updates all charts, KPIs, sanity checks, and cash flow projections."
              context="Use this after changing prices, volumes, or costs to see the complete financial picture. The simulation respects all enabled channels, discounts, and overrides."
            />
          </div>
          <div className="hidden sm:flex items-center gap-0.5 shrink-0">
            <Button size="sm" onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl+Z)" className="h-8 w-8 p-0 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 disabled:opacity-40 shadow-sm">
              <Undo className="h-4 w-4 text-slate-500" />
            </Button>
            <FieldHelp
              label="Undo"
              meaning="Revert the most recent input change."
              context="Keyboard shortcut: Ctrl+Z. Each undo step restores one field to its previous value."
            />
            <Button size="sm" onClick={onRedo} disabled={!canRedo} title="Redo (Ctrl+Y)" className="h-8 w-8 p-0 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 disabled:opacity-40 shadow-sm">
              <Redo className="h-4 w-4 text-slate-500" />
            </Button>
            <FieldHelp
              label="Redo"
              meaning="Re-apply a previously undone change."
              context="Keyboard shortcut: Ctrl+Y. Only available immediately after an undo."
            />
          </div>
          <div className="flex items-center shrink-0">
            <Button size="sm" onClick={onToggleUnitSystem} title={`Switch to ${unitSystem === 'mg' ? 'ounces' : 'milligrams'}`} className="h-8 px-2 bg-cyan-50 hover:bg-cyan-100 text-cyan-700 border border-cyan-200 shadow-sm">
              <Scale className="h-4 w-4 text-cyan-600" />
            </Button>
            <FieldHelp
              label="Unit System"
              meaning="Switch between milligrams (mg) and ounces (oz) for weight display throughout the model."
              context="This affects ingredient weights, packaging weights, and shipping rate lookups. All internal calculations remain in milligrams; only the display unit changes."
            />
          </div>
          <div className="w-px h-6 bg-border shrink-0" />
          {/* Label + Note inputs */}
          <div className="hidden md:flex items-center gap-1.5 min-w-0">
            <div className="flex items-center min-w-0">
              <Input
                placeholder="Label..."
                className="w-28 lg:w-36 h-8 text-sm"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                title="Scenario name"
              />
              <FieldHelp
                label="Scenario Label"
                meaning="A short name for this model configuration."
                context="Appears in the saved scenario list and is used as the default filename for exports. Keep it descriptive (e.g., 'Q1 Wholesale Push')."
              />
            </div>
            <div className="flex items-center min-w-0">
              <Input
                placeholder="Notes..."
                className="w-28 lg:w-36 h-8 text-sm"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                title="Optional notes"
              />
              <FieldHelp
                label="Scenario Notes"
                meaning="Optional free-form notes attached to this scenario."
                context="Useful for version tracking, assumptions, or context you want preserved with the saved model. Notes are stored locally with the scenario."
              />
            </div>
          </div>
          <div className="flex items-center shrink-0">
            <Button size="sm" onClick={handleSaveScenario} disabled={saving} className="h-8 bg-green-50 hover:bg-green-100 text-green-700 border border-green-300 hover:border-green-400 shadow-sm" title="Save scenario">
              <Save className="h-4 w-4 text-green-600" />
            </Button>
            <FieldHelp
              label="Save Scenario"
              meaning="Save the current model state with label and notes to browser local storage."
              context="Saved scenarios persist across browser sessions and can be loaded later from the scenario manager. Up to 50 scenarios can be stored."
            />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <div className="flex items-center shrink-0">
                <Button size="sm" aria-label="Export model" title="Export model" className="h-8 px-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 shadow-sm">
                  <Download className="h-4 w-4 text-blue-600" />
                </Button>
                <FieldHelp
                  label="Export Model"
                  meaning="Download your model data in CSV, PDF, or Excel format."
                  context="CSV exports raw tabular data. PDF generates a one-page summary. Excel exports the full model with multiple sheets. The scenario label is used as the default filename."
                />
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleExport("csv")}><FileText className="h-4 w-4 mr-2 text-blue-500" /> CSV</DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExport("pdf")}><FileText className="h-4 w-4 mr-2 text-red-500" /> PDF</DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExport("excel")}><FileSpreadsheet className="h-4 w-4 mr-2 text-green-500" /> Excel</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <div className="flex items-center shrink-0">
            <Button
              size="sm"
              onClick={handleShare}
              disabled={sharePending}
              aria-busy={sharePending}
              aria-label="Share model"
              className="h-8 px-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 shadow-sm"
              title="Copy a link containing your model data"
            >
              <Share2 className="h-4 w-4 text-indigo-600" />
            </Button>
            <FieldHelp
              label="Share Model"
              meaning="Copy a shareable link containing your complete model state to the clipboard."
              context="The link encodes all current inputs and can be sent to team members. If the model is too large for a URL, save a scenario file instead. Links do not expire."
            />
          </div>
          <div className="flex items-center shrink-0">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="sm" className="h-8 w-8 p-0 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 shadow-sm" title="Reset all" aria-label="Reset all">
                  <RotateCcw className="h-4 w-4 text-red-600" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Reset all calculator data?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This restores every input to its default values and clears Undo history. Saved scenarios are not deleted. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="gap-2">
                  <Button size="sm" variant="outline" onClick={() => handleExport("csv")}>
                    <Download className="h-4 w-4 mr-1" /> Export before reset
                  </Button>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={onReset} className="bg-red-600 text-white hover:bg-red-700">
                    Reset all
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <FieldHelp
              label="Reset All"
              meaning="Clear all inputs and restore default values."
              context="This action cannot be undone. Saved scenarios are preserved. Consider exporting before resetting if you want to keep the current configuration."
            />
          </div>
        </div>
      </div>

      {mobileToolsOpen && (
        <div id="mobile-header-tools" className="sm:hidden border-t bg-muted/20">
          <div className="container mx-auto px-4 py-3 space-y-4">
            <section aria-labelledby="mobile-help-heading" className="space-y-2">
              <h2 id="mobile-help-heading" className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Help &amp; guidance
              </h2>
              <div className="grid grid-cols-2 gap-2">
                <TutorialButton onOpenTab={onOpenTab} />
                <FeatureList showLabel onOpenTab={onOpenTab} />
                <Guide onOpenTab={onOpenTab} />
                <OnboardingWizard showLabel onOpenTab={onOpenTab} />
              </div>
            </section>

            <section aria-labelledby="mobile-actions-heading" className="space-y-2">
              <h2 id="mobile-actions-heading" className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Model actions
              </h2>
              <div className="grid grid-cols-3 gap-2">
                <Button variant="outline" onClick={() => { setMobileToolsOpen(false); onSimulateClick(); }}>
                  <TrendingUp className="h-4 w-4 text-amber-600" /> Simulate
                </Button>
                <Button variant="outline" onClick={onUndo} disabled={!canUndo}>
                  <Undo className="h-4 w-4" /> Undo
                </Button>
                <Button variant="outline" onClick={onRedo} disabled={!canRedo}>
                  <Redo className="h-4 w-4" /> Redo
                </Button>
              </div>
            </section>

            <section aria-labelledby="mobile-scenario-heading" className="space-y-2">
              <h2 id="mobile-scenario-heading" className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                Scenario details
                <FieldHelp
                  label="Scenario Details"
                  meaning="Name and describe your model configuration before saving."
                  context="The label appears in the scenario list and export filenames. Notes help track versions or document assumptions for team members."
                />
              </h2>
              <div className="space-y-1">
                <Label htmlFor="mobile-scenario-label" className="flex items-center gap-1">
                  Label
                  <FieldHelp
                    label="Scenario Label"
                    meaning="A short name for this model configuration."
                    context="Appears in the saved scenario list and is used as the default filename for exports."
                  />
                </Label>
                <Input
                  id="mobile-scenario-label"
                  placeholder="Scenario label"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  autoComplete="off"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="mobile-scenario-notes" className="flex items-center gap-1">
                  Notes
                  <FieldHelp
                    label="Scenario Notes"
                    meaning="Optional free-form notes attached to this scenario."
                    context="Useful for version tracking, assumptions, or context you want preserved with the saved model."
                  />
                </Label>
                <Input
                  id="mobile-scenario-notes"
                  placeholder="Scenario notes"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  autoComplete="off"
                />
              </div>
              <Button
                onClick={handleSaveScenario}
                disabled={saving}
                className="w-full bg-green-50 hover:bg-green-100 text-green-700 border border-green-300 hover:border-green-400"
              >
                <Save className="h-4 w-4 text-green-600" /> Save scenario with details
              </Button>
            </section>
          </div>
        </div>
      )}

      <Dialog open={manualShareUrl !== null} onOpenChange={(open) => { if (!open) setManualShareUrl(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Copy your share link</DialogTitle>
            <DialogDescription>
              Your browser did not allow automatic clipboard access. This link contains your current model. Select it and copy it with your keyboard or device menu.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="manual-share-link">Share link</Label>
            <Input
              ref={shareLinkInputRef}
              id="manual-share-link"
              value={manualShareUrl ?? ""}
              readOnly
              autoFocus
              onFocus={(event) => event.currentTarget.select()}
              onClick={(event) => event.currentTarget.select()}
              className="font-mono text-xs"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={selectShareLink}>Select link</Button>
            <DialogClose asChild>
              <Button>Done</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </header>
  );
}
