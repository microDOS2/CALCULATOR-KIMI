import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";
import type { SKU, PackagingLayer } from "@/types/calculator";
import { FormulaTooltip } from "@/components/FormulaTooltip";
import { InfoTooltip, FieldHelp } from "@/components/InfoTooltip";
import { money3, fmtWeightGrams, calculatePackagingCostPerPack, calculatePackagingWeightPerPack } from "@/lib/calculator";

interface PackagingTabProps {
  skus: SKU[];
  unitSystem: 'mg' | 'oz';
  skuPackagingCosts: { skuId: string; skuName: string; packagingCosts: { id: string; name: string; costPerPack: number }[]; totalCostPerPack: number; totalWeightPerPack: number }[];
  totalPackagingCostPerPack: number;
  totalPackagingWeightPerPack: number;
  totalUnitWeightPerPack: number;
  addLayer: (skuId: string) => void;
  updateLayer: (skuId: string, layerId: string, patch: Partial<PackagingLayer>) => void;
  removeLayer: (skuId: string, layerId: string) => void;
}

export function PackagingTab({
  skus,
  unitSystem,
  skuPackagingCosts,
  totalPackagingCostPerPack,
  totalPackagingWeightPerPack,
  totalUnitWeightPerPack,
  addLayer,
  updateLayer,
  removeLayer,
}: PackagingTabProps) {
  const [selectedSkuId, setSelectedSkuId] = useState(skus[0]?.id ?? "");
  const selectedSku = skus.find((s) => s.id === selectedSkuId);

  // Real-time per-SKU totals from raw SKU data (not order-dependent)
  const liveSkuTotals = useMemo(() => {
    if (!selectedSku) return null;
    return {
      costPerPack: calculatePackagingCostPerPack(selectedSku.packaging, selectedSku.unitsPerPack),
      weightPerPack: calculatePackagingWeightPerPack(selectedSku.packaging, selectedSku.unitsPerPack),
      includedCount: selectedSku.packaging.filter((l) => l.included).length,
      totalCount: selectedSku.packaging.length,
    };
  }, [selectedSku]);

  return (
    <div className="space-y-6">
      {/* SKU Selector */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-base">
                Packaging by SKU
                <InfoTooltip text="Each SKU can have its own unique packaging configuration. Select an SKU to edit its packaging layers. Toggle Include on/off to see costs update in real time. Excluded layers are shown at 50% opacity." label="Per-SKU Packaging" />
              </CardTitle>
              <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-destructive/10 text-destructive">Required</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">Each SKU has its own packaging. Select an SKU to edit its layers. Toggle Include to see live cost changes.</p>
          </div>
          <Select value={selectedSkuId} onValueChange={setSelectedSkuId}>
            <SelectTrigger className="w-full sm:w-48 h-8">
              <SelectValue placeholder="Select SKU" />
            </SelectTrigger>
            <SelectContent>
              {skus.map((sku) => (
                <SelectItem key={sku.id} value={sku.id}>
                  {sku.name} ({sku.unitsPerPack} units/pack)
                  <FieldHelp
                    label={`Select ${sku.name}`}
                    meaning={`Switch to editing packaging for ${sku.name}.`}
                    context={`Each SKU can have different packaging layers, costs, and weights. The selector shows units per pack to help you verify the right SKU.`}
                  />
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardHeader>

        {selectedSku && (
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm text-muted-foreground">
                Editing packaging for <strong>{selectedSku.name}</strong> · {selectedSku.unitsPerPack} units per pack
                {liveSkuTotals && (
                  <span className="ml-2 text-xs">
                    ({liveSkuTotals.includedCount}/{liveSkuTotals.totalCount} layers included)
                  </span>
                )}
              </div>
              <Button size="sm" variant="outline" onClick={() => addLayer(selectedSku.id)}>
                <Plus className="h-4 w-4 mr-1" /> Add Layer
              </Button>
            </div>

            <div className="hidden md:grid grid-cols-[1fr_auto_auto_auto_auto_auto] gap-2 items-center text-xs text-muted-foreground px-1">
              <span>Layer Name</span>
              <span>Cost / Unit</span>
              <span>Units / Layer</span>
              <span>Weight ({unitSystem === 'mg' ? 'g' : 'oz'})</span>
              <span>Include</span>
              <span></span>
            </div>
            {selectedSku.packaging.map((layer) => (
              <div
                key={layer.id}
                className={`grid grid-cols-2 md:grid-cols-[1fr_auto_auto_auto_auto_auto] gap-2 items-center rounded border p-3 md:border-0 md:px-1 md:py-0.5 transition-opacity ${
                  layer.included ? 'opacity-100' : 'opacity-50 bg-muted/30'
                }`}
              >
                <label className="col-span-2 space-y-1 md:col-span-1 md:space-y-0">
                  <span className="text-xs text-muted-foreground md:hidden">Layer Name</span>
                  <Input aria-label="Layer name" placeholder="Layer name" value={layer.name}
                    onChange={(e) => updateLayer(selectedSku.id, layer.id, { name: e.target.value })} className="h-8" />
                </label>
                <label className="space-y-1 md:space-y-0">
                  <span className="text-xs text-muted-foreground md:hidden">
                    Cost / Unit
                    <FieldHelp
                      label="Packaging Cost per Unit"
                      meaning="The cost of this packaging layer for one individual unit within the layer."
                      formula={`Cost per pack contribution = cost/unit × (units/pack ÷ units/layer)\nCurrent contribution: ${money3(layer.costPerUnit * (selectedSku.unitsPerPack / Math.max(1, layer.unitsPerLayer)))}`}
                      context="If unitsPerLayer is 1, this is the cost per pack directly. If unitsPerLayer is greater than 1 (e.g., 10 units per inner sleeve), the cost is amortized across those units. Negative values are not allowed."
                      example="$0.50 per bottle, $1.50 per outer box that holds 1 unit."
                    />
                  </span>
                  <Input aria-label="Cost per unit" type="number" step="0.01" min={0} value={layer.costPerUnit}
                    onChange={(e) => updateLayer(selectedSku.id, layer.id, { costPerUnit: Math.max(0, Number(e.target.value)) })} className="h-8 w-full md:w-24" />
                </label>
                <label className="space-y-1 md:space-y-0">
                  <span className="text-xs text-muted-foreground md:hidden">
                    Units / Layer
                    <FieldHelp
                      label="Units per Layer"
                      meaning="How many product units are contained in one instance of this packaging layer."
                      formula={`Cost per pack = cost/unit × (units/pack ÷ units/layer)\nCurrent: ${selectedSku.unitsPerPack} ÷ ${layer.unitsPerLayer} = ${(selectedSku.unitsPerPack / Math.max(1, layer.unitsPerLayer)).toFixed(2)} multiplier`}
                      context="Default is 1 (one unit per layer). Set higher for shared packaging like multi-unit sleeves or cases. Minimum is 1. A higher number spreads the layer cost across more units, reducing per-pack cost."
                      example="1 bottle per primary container, 6 bottles per display box, 24 bottles per shipping case."
                    />
                  </span>
                  <Input aria-label="Units per layer" type="number" min={1} value={layer.unitsPerLayer}
                    onChange={(e) => updateLayer(selectedSku.id, layer.id, { unitsPerLayer: Math.max(1, Number(e.target.value)) })} className="h-8 w-full md:w-24" />
                </label>
                <label className="space-y-1 md:space-y-0">
                  <span className="text-xs text-muted-foreground md:hidden">
                    Weight ({unitSystem === 'mg' ? 'g' : 'oz'})
                    <FieldHelp
                      label={`Packaging Weight per Unit (${unitSystem === 'mg' ? 'grams' : 'ounces'})`}
                      meaning={`The weight of this packaging layer for one unit, in ${unitSystem === 'mg' ? 'grams' : 'ounces'}.`}
                      formula={`Weight per pack = weight/unit × (units/pack ÷ units/layer)\nTotal packaging weight = Σ(weight per pack) for all included layers`}
                      context="Used for shipping rate table lookups (grams) and total unit weight calculations. Excluded layers do not contribute to weight or cost."
                      example="Primary bottle: 5g, Outer box: 15g, Shipping case: 50g."
                    />
                  </span>
                  <Input aria-label={`Weight per unit in ${unitSystem === 'mg' ? 'grams' : 'ounces'}`} type="number" step="0.1" min={0} value={layer.weightPerUnit}
                    onChange={(e) => updateLayer(selectedSku.id, layer.id, { weightPerUnit: Math.max(0, Number(e.target.value)) })} className="h-8 w-full md:w-24" title={`Weight in ${unitSystem === 'mg' ? 'grams' : 'ounces'} per unit`} />
                </label>
                <div className="flex items-center justify-center gap-2">
                  <span className="text-xs text-muted-foreground md:hidden">
                    Include
                    <FieldHelp
                      label="Include Layer"
                      meaning="Whether this packaging layer is included in cost and weight calculations."
                      context="Toggle off to model packaging reduction or optional tiers (e.g., display packaging). Excluded layers appear at 50% opacity and contribute $0 cost and 0g weight."
                      example="Turn off 'Display Packaging' to see cost savings from retail-only vs. shelf-ready packaging."
                    />
                  </span>
                  <Checkbox checked={layer.included}
                    onCheckedChange={(v) => updateLayer(selectedSku.id, layer.id, { included: !!v })} />
                </div>
                <Button size="sm" variant="ghost" className="text-destructive h-8 justify-self-end" aria-label={`Remove ${layer.name || 'packaging layer'}`}
                  onClick={() => removeLayer(selectedSku.id, layer.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}

            {/* Live per-SKU totals — always visible, not order-dependent */}
            {liveSkuTotals && (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 pt-2 border-t">
                <FormulaTooltip
                  label={`${selectedSku.name} Packaging Cost / Pack`}
                  formula={`Σ(included layer cost/unit × (units/pack ÷ units/layer)) = ${money3(liveSkuTotals.costPerPack)}`}
                  meaning="Total packaging cost for one pack of this SKU, including only included layers."
                  context={`${liveSkuTotals.includedCount} of ${liveSkuTotals.totalCount} layers are active. This is a per-SKU value, not weighted by order composition.`}
                >
                  <Card className="cursor-help bg-muted/30">
                    <CardContent className="p-3">
                      <div className="text-xs text-muted-foreground">Packaging Cost / Pack</div>
                      <div className="text-lg font-bold tabular-nums">{money3(liveSkuTotals.costPerPack)}</div>
                    </CardContent>
                  </Card>
                </FormulaTooltip>
                <FormulaTooltip
                  label={`${selectedSku.name} Packaging Weight / Pack`}
                  formula={`Σ(included layer weight × (units/pack ÷ units/layer)) = ${fmtWeightGrams(liveSkuTotals.weightPerPack, unitSystem)}`}
                  meaning="Total packaging weight for one pack of this SKU, in grams (or ounces)."
                  context={`Used for shipping rate calculations and total unit weight. ${liveSkuTotals.includedCount} layers included.`}
                >
                  <Card className="cursor-help bg-blue-50 dark:bg-blue-900/20">
                    <CardContent className="p-3">
                      <div className="text-xs text-muted-foreground">Packaging Weight / Pack</div>
                      <div className="text-lg font-bold tabular-nums">{fmtWeightGrams(liveSkuTotals.weightPerPack, unitSystem)}</div>
                    </CardContent>
                  </Card>
                </FormulaTooltip>
                <FormulaTooltip
                  label="Included Layers"
                  formula={`${liveSkuTotals.includedCount} of ${liveSkuTotals.totalCount} layers are included in cost calculations`}
                  meaning="Count of active vs. total packaging layers for this SKU."
                  context="Toggle layers on/off to see real-time cost and weight changes."
                >
                  <Card className="cursor-help">
                    <CardContent className="p-3">
                      <div className="text-xs text-muted-foreground">Included Layers</div>
                      <div className="text-lg font-bold tabular-nums">{liveSkuTotals.includedCount} / {liveSkuTotals.totalCount}</div>
                    </CardContent>
                  </Card>
                </FormulaTooltip>
              </div>
            )}
          </CardContent>
        )}
      </Card>

      {/* All SKUs Overview */}
      {skuPackagingCosts.length > 0 ? (
        <Card>
          <CardHeader>
            <div className="space-y-1">
              <CardTitle className="text-base">
                Packaging Comparison Across SKUs (Order-based)
                <InfoTooltip text="These are weighted by your Order Composition quantities. SKUs with 0 order quantity won't appear here. Costs and weights are order-weighted averages." label="SKU Comparison" />
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {skuPackagingCosts.map((spc) => (
                <FormulaTooltip
                  key={spc.skuId}
                  label={`${spc.skuName} Packaging`}
                  formula={`Cost: ${money3(spc.totalCostPerPack)} per pack\nWeight: ${fmtWeightGrams(spc.totalWeightPerPack, unitSystem)} per pack`}
                  meaning="Per-SKU packaging cost and weight, weighted by order quantity."
                  context={`This SKU appears because it has a non-zero order quantity. Select it in the editor above to modify its layers.`}
                >
                  <Card className={spc.skuId === selectedSkuId ? "border-primary cursor-help" : "cursor-help"}>
                    <CardContent className="p-3">
                      <div className="text-xs text-muted-foreground font-medium">{spc.skuName}</div>
                      <div className="text-lg font-bold tabular-nums">{money3(spc.totalCostPerPack)}</div>
                      <div className="text-xs text-muted-foreground">{fmtWeightGrams(spc.totalWeightPerPack, unitSystem)}</div>
                    </CardContent>
                  </Card>
                </FormulaTooltip>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-4 text-center text-sm text-muted-foreground">
            Add quantities to Order Composition to see SKU comparison cards.
          </CardContent>
        </Card>
      )}

      {/* Weight Summary */}
      <Card>
        <CardHeader>
          <div className="space-y-1">
            <CardTitle className="text-base">
              Weight Summary (Weighted Average)
              <InfoTooltip text="These are weighted-average weights across all SKUs based on your order composition. Total Unit Weight includes both ingredients and packaging." label="Weight Summary" />
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <FormulaTooltip
              label="Packaging Weight / Pack"
              formula={`Weighted average packaging weight = Σ(packaging weight per pack × order qty) / total packs = ${fmtWeightGrams(totalPackagingWeightPerPack, unitSystem)}`}
              meaning="Average packaging weight per pack across all SKUs, weighted by order quantity."
              context="Used for shipping rate table lookups. If no order quantities are set, this is 0."
            >
              <Card className="cursor-help bg-blue-50 dark:bg-blue-900/20">
                <CardContent className="p-3">
                  <div className="text-xs text-muted-foreground">Packaging Weight / Pack</div>
                  <div className="text-xl font-bold tabular-nums">{fmtWeightGrams(totalPackagingWeightPerPack, unitSystem)}</div>
                </CardContent>
              </Card>
            </FormulaTooltip>

            <FormulaTooltip
              label="Total Packaging Cost / Pack"
              formula={`Weighted average packaging cost = Σ(packaging cost per pack × order qty) / total packs = ${money3(totalPackagingCostPerPack)}`}
              meaning="Average packaging cost per pack across all SKUs, weighted by order quantity."
              context="Part of COGS. If no order quantities are set, this is $0."
            >
              <Card className="cursor-help bg-muted/30">
                <CardContent className="p-3">
                  <div className="text-xs text-muted-foreground">Packaging Cost / Pack</div>
                  <div className="text-xl font-bold tabular-nums">{money3(totalPackagingCostPerPack)}</div>
                </CardContent>
              </Card>
            </FormulaTooltip>

            <FormulaTooltip
              label="Total Unit Weight / Pack"
              formula={`Ingredient weight + Packaging weight = (${(totalUnitWeightPerPack - totalPackagingWeightPerPack).toFixed(1)}g ingredients) + (${totalPackagingWeightPerPack.toFixed(1)}g packaging) = ${fmtWeightGrams(totalUnitWeightPerPack, unitSystem)}`}
              meaning="Combined weight of all ingredients plus all packaging layers for one average pack."
              context="The total ship weight per pack. Used by the weight-based shipping rate table to look up retail shipping costs. If order quantities are 0, this uses the first SKU's configuration as a fallback."
            >
              <Card className="cursor-help bg-primary/10">
                <CardContent className="p-3">
                  <div className="text-xs text-muted-foreground">Total Unit Weight / Pack</div>
                  <div className="text-xl font-bold tabular-nums">{fmtWeightGrams(totalUnitWeightPerPack, unitSystem)}</div>
                </CardContent>
              </Card>
            </FormulaTooltip>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
