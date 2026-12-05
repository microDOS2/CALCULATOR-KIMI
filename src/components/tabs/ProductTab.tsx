import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Trash2, Scale } from "lucide-react";
import { FormulaTooltip, FormulaBadge } from "@/components/FormulaTooltip";
import { InfoTooltip, FieldHelp } from "@/components/InfoTooltip";
import type { CalculatorState, CalculationResult, SKU, Ingredient } from "@/types/calculator";
import { money3, MG_PER_OZ, toOz, fmtWeight } from "@/lib/calculator";
import { CsvImportSection } from "@/components/CsvImportSection";

interface ProductTabProps {
  state: CalculatorState;
  result: CalculationResult;
  addSKU: () => void;
  removeSKU: (id: string) => void;
  updateSKU: (id: string, patch: Partial<SKU>) => void;
  updateOrderQty: (skuId: string, qty: number) => void;
  addIngredient: () => void;
  setIngredients: (ingredients: Ingredient[]) => void;
  updateIngredient: (id: string, patch: Partial<{ name?: string; mgPerUnit?: number; costPerMg?: number; moqTiers?: { minOrderMg: number; costPerMg: number }[] }>) => void;
  removeIngredient: (id: string) => void;
}

function enforceMix(key: "mixR" | "mixW" | "mixD", value: number, sku: SKU): Partial<SKU> {
  const clamped = Math.max(0, Math.min(100, value));
  const others = (["mixR", "mixW", "mixD"] as const).filter((k) => k !== key);
  const rem = 100 - clamped;
  const currentOtherTotal = others.reduce((sum, k) => sum + (sku[k] || 0), 0);
  const result: Partial<SKU> = { [key]: clamped };
  if (currentOtherTotal === 0) {
    const split = rem / others.length;
    others.forEach((k) => (result[k] = Math.round(split * 10) / 10));
  } else {
    const factor = rem / currentOtherTotal;
    others.forEach((k) => (result[k] = Math.round((sku[k] || 0) * factor * 10) / 10));
  }
  const finalTotal = (result.mixR ?? sku.mixR) + (result.mixW ?? sku.mixW) + (result.mixD ?? sku.mixD);
  const diff = Math.round((100 - finalTotal) * 10) / 10;
  if (diff !== 0 && others.length > 0) {
    result[others[0]] = Math.round(((result[others[0]] ?? sku[others[0]]) + diff) * 10) / 10;
  }
  return result;
}

type IngError = { mgPerUnit?: string; costPerMg?: string };

export function ProductTab({
  state,
  result,
  addSKU,
  removeSKU,
  updateSKU,
  updateOrderQty,
  addIngredient,
  setIngredients,
  updateIngredient,
  removeIngredient,
}: ProductTabProps) {
  const [ingErrors, setIngErrors] = useState<Record<string, IngError>>({});

  const clampIng = useCallback((id: string, field: keyof IngError, raw: number, setter: (v: number) => void) => {
    const clamped = Math.max(0, raw);
    setter(clamped);
    if (raw < 0) {
      setIngErrors((prev) => ({ ...prev, [id]: { ...prev[id], [field]: "Value cannot be negative. Clamped to 0." } }));
      setTimeout(() => {
        setIngErrors((prev) => {
          const next = { ...prev, [id]: { ...prev[id], [field]: undefined } };
          if (!next[id].mgPerUnit && !next[id].costPerMg) {
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { [id]: _removed, ...rest } = next;
            return rest;
          }
          return next;
        });
      }, 3000);
    }
  }, []);

  return (
    <div className="space-y-6">
      {/* SKU Editor */}
      <Card>
        <CardHeader className="flex flex-row items-start justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-base">
                Product Specifications (SKUs)
                <InfoTooltip text="A Stock Keeping Unit (SKU) is a unique product variant. Define your product(s) here — what goes in each pack, the retail price, and how sales split across channels. You can add multiple SKUs to compare different product variants." label="SKUs" />
              </CardTitle>
              <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-destructive/10 text-destructive">Required</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">Define each product variant, units per pack, retail price, and channel sales mix.</p>
          </div>
          <Button size="sm" variant="outline" onClick={addSKU}>
            <Plus className="h-4 w-4 mr-1" /> Add SKU
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {state.skus.map((sku) => (
            <div key={sku.id} className="border rounded-lg p-4 space-y-3">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <Label htmlFor={`sku-name-${sku.id}`} className="text-xs">
                    SKU Name
                    <FieldHelp
                      label="SKU Name"
                      meaning="A human-readable identifier for this product variant."
                      context="Used in reports, order composition, and packaging configuration. Keep names short but descriptive."
                    />
                  </Label>
                  <Input id={`sku-name-${sku.id}`} value={sku.name} onChange={(e) => updateSKU(sku.id, { name: e.target.value })} className="h-8" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`sku-units-${sku.id}`} className="text-xs">
                    Units / Pack
                    <FieldHelp
                      label="Units per Pack"
                      meaning="How many individual items (pills, capsules, items) are inside one retail pack."
                      formula={`Current: ${sku.unitsPerPack} units/pack\nTotal ingredient cost scales linearly with this number.`}
                      context="Affects total ingredient cost per pack, total weight, and COGS. Minimum is 1."
                      example="60 capsules per bottle, 30 servings per container, 12 bars per box."
                    />
                  </Label>
                  <Input id={`sku-units-${sku.id}`} type="number" min={1} inputMode="decimal" value={sku.unitsPerPack}
                    onChange={(e) => updateSKU(sku.id, { unitsPerPack: Math.max(1, Number(e.target.value)) })} className="h-8" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`sku-price-${sku.id}`} className="text-xs">
                    Retail Price / Pack
                    <FieldHelp
                      label="Retail Price per Pack"
                      meaning="The full consumer-facing price for one pack before any discounts, taxes, or shipping."
                      formula={`Current: ${money3(sku.retailPrice)}\nWholesale = Retail × (1 − Wholesale Discount%)\nDistributor = Wholesale × (1 − Distributor Discount%)`}
                      context="This is the anchor price. All channel prices cascade from it. A $0 price produces zero revenue and makes margin percentages unavailable. Values are clamped to non-negative."
                      example="$57.50 per bottle, $29.99 per box."
                    />
                  </Label>
                  <Input id={`sku-price-${sku.id}`} type="number" step="0.01" min={0} inputMode="decimal" value={sku.retailPrice}
                    onChange={(e) => updateSKU(sku.id, { retailPrice: Math.max(0, Number(e.target.value)) })} className="h-8" />
                  {sku.retailPrice === 0 && (
                    <p className="text-xs text-amber-700" role="status" aria-live="polite">A $0 price produces no revenue and makes margin percentages unavailable.</p>
                  )}
                </div>
                <div className="flex items-end">
                  <Button size="sm" variant="ghost" className="text-destructive"
                    onClick={() => removeSKU(sku.id)} disabled={state.skus.length <= 1}
                    aria-label={`Remove SKU ${sku.name || sku.id}`}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(["mixR", "mixW", "mixD"] as const).map((k) => (
                  <div key={k} className="space-y-1">
                    <Label htmlFor={`sku-${sku.id}-${k}`} className="text-xs">
                      % {k === "mixR" ? "Retail" : k === "mixW" ? "Wholesale" : "Distributor"}
                      <FieldHelp
                        label={`${k === "mixR" ? "Retail" : k === "mixW" ? "Wholesale" : "Distributor"} Sales Mix`}
                        meaning={`What percentage of this SKU's sales go through the ${k === "mixR" ? "Retail" : k === "mixW" ? "Wholesale" : "Distributor"} channel.`}
                        formula={`Current: ${sku[k]}%\nAll three channels must sum to 100%. When you change one, the others auto-adjust proportionally.`}
                        context={`Used to split order quantity and monthly volume into channel-specific pack counts. If set to 0, no packs flow through this channel for this SKU.`}
                        example="Retail 40%, Wholesale 35%, Distributor 25%"
                      />
                    </Label>
                    <Input id={`sku-${sku.id}-${k}`} type="number" min={0} max={100} inputMode="decimal" value={sku[k]}
                      onChange={(e) => updateSKU(sku.id, enforceMix(k, Number(e.target.value), sku))} className="h-8" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Order Composition */}
      <Card>
        <CardHeader>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-base">
                Order Composition
                <InfoTooltip text="Order Composition defines how many packs of each SKU you are ordering in a single purchase order. This drives the Purchase Order analysis and blended (weighted-average) calculations across all channels. Set quantities to 0 for SKUs not in this order." label="Order Composition" />
              </CardTitle>
              <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-secondary text-secondary-foreground">Optional</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">Set how many packs of each SKU you are ordering. Drives PO and blended calculations.</p>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {state.skus.map((sku) => {
              const item = state.order.find((o) => o.skuId === sku.id);
              return (
                <div key={sku.id} className="space-y-1">
                  <Label htmlFor={`order-qty-${sku.id}`} className="text-xs font-medium">
                    {sku.name}
                    <FieldHelp
                      label={`Order Quantity — ${sku.name}`}
                      meaning="How many packs of this SKU are in the current purchase order."
                      formula={`Current: ${item?.qty ?? 0} packs\nOrder total = Σ(packs × units/pack) total units\nBlended values = weighted average across all SKUs by order quantity.`}
                      context="This is the purchase order quantity, NOT monthly sales volume. Used for PO analysis, ingredient MOQ tier selection, and blended cost calculations. Set to 0 if this SKU is not in the order. Negative values are clamped to 0."
                      example="500 packs of SKU A, 250 packs of SKU B."
                    />
                  </Label>
                  <Input id={`order-qty-${sku.id}`} type="number" min={0} inputMode="decimal" value={item?.qty ?? 0}
                    onChange={(e) => updateOrderQty(sku.id, Math.max(0, Number(e.target.value)))} className="h-8" />
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Ingredients */}
      <Card>
        <CardHeader className="flex flex-row items-start justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-base">
                Ingredients / Components
                <InfoTooltip text="Ingredients are the raw materials that go into each unit of your product. Enter the amount per unit (in milligrams) and the cost per milligram. The calculator multiplies these to get your total ingredient cost per pack. This is your raw material / direct material cost." label="Ingredients / Components" />
                <FormulaBadge
                  label="Ingredients"
                  formula={`Σ(mg/unit × units/pack × $/mg) = ${money3(result.avgIngCostPerPack)} per pack`}
                  meaning="Total ingredient cost is the sum of each ingredient's weight per unit, multiplied by units per pack, multiplied by the effective cost per milligram (after MOQ tier selection)."
                  context="This is your direct material cost — the core variable cost of goods sold."
                />
              </CardTitle>
              <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-destructive/10 text-destructive">Required</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">List raw materials per unit. Enter mg per unit and cost per mg. Drives COGS calculation.</p>
          </div>
          <Button size="sm" variant="outline" onClick={addIngredient}>
            <Plus className="h-4 w-4 mr-1" /> Add
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-[1fr_auto_auto_auto] gap-2 items-center text-xs text-muted-foreground px-1">
            <span>Name</span>
            <span>{state.unitSystem === 'mg' ? 'mg / unit' : 'oz / unit'}</span>
            <span>{state.unitSystem === 'mg' ? '$ / mg' : '$ / oz'}</span>
            <span></span>
          </div>
          {state.ingredients.map((ing) => {
            const err = ingErrors[ing.id];
            const mgFieldId = `ing-mg-${ing.id}`;
            const costFieldId = `ing-cost-${ing.id}`;
            const nameFieldId = `ing-name-${ing.id}`;

            return (
            <div key={ing.id} className="space-y-2">
              <div className="grid grid-cols-[1fr_auto_auto_auto] gap-2 items-center">
                <Input id={nameFieldId} placeholder="Name" value={ing.name}
                  onChange={(e) => updateIngredient(ing.id, { name: e.target.value })} className="h-8"
                  aria-label={`Ingredient name for ${ing.name || 'new ingredient'}`} />
                <div className="space-y-0.5">
                  <Label htmlFor={mgFieldId} className="text-[10px] text-muted-foreground sr-only">
                    {state.unitSystem === 'mg' ? 'mg / unit' : 'oz / unit'}
                  </Label>
                  <Input id={mgFieldId} type="number" step={state.unitSystem === 'mg' ? "0.0001" : "0.000001"}
                    inputMode="decimal"
                    placeholder={state.unitSystem === 'mg' ? 'mg' : 'oz'}
                    value={state.unitSystem === 'mg' ? ing.mgPerUnit : Number((ing.mgPerUnit / MG_PER_OZ).toFixed(6))}
                    onChange={(e) => {
                      const raw = Number(e.target.value);
                      clampIng(ing.id, 'mgPerUnit', raw, (clamped) => {
                        updateIngredient(ing.id, { mgPerUnit: state.unitSystem === 'mg' ? clamped : clamped * MG_PER_OZ });
                      });
                    }} className="h-8 w-28"
                    aria-label={`${state.unitSystem === 'mg' ? 'Milligrams' : 'Ounces'} per unit for ${ing.name || 'new ingredient'}`} />
                </div>
                <div className="space-y-0.5">
                  <Label htmlFor={costFieldId} className="text-[10px] text-muted-foreground sr-only">
                    {state.unitSystem === 'mg' ? '$ / mg' : '$ / oz'}
                  </Label>
                  <Input id={costFieldId} type="number" step={state.unitSystem === 'mg' ? "0.000001" : "0.0000001"}
                    inputMode="decimal"
                    placeholder={state.unitSystem === 'mg' ? '$/mg' : '$/oz'}
                    value={state.unitSystem === 'mg' ? ing.costPerMg : Number((ing.costPerMg * MG_PER_OZ).toFixed(7))}
                    onChange={(e) => {
                      const raw = Number(e.target.value);
                      clampIng(ing.id, 'costPerMg', raw, (clamped) => {
                        updateIngredient(ing.id, { costPerMg: state.unitSystem === 'mg' ? clamped : clamped / MG_PER_OZ });
                      });
                    }} className="h-8 w-28"
                    aria-label={`Cost per ${state.unitSystem === 'mg' ? 'milligram' : 'ounce'} for ${ing.name || 'new ingredient'}`} />
                </div>
                <Button size="sm" variant="ghost" className="text-destructive h-8"
                  onClick={() => removeIngredient(ing.id)}
                  aria-label={`Remove ingredient ${ing.name || ing.id}`}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              {(err?.mgPerUnit || err?.costPerMg) && (
                <p className="text-xs text-red-600" role="status" aria-live="polite">
                  {err?.mgPerUnit || err?.costPerMg}
                </p>
              )}

              {/* MOQ Tier Editor */}
              <Card className="border-dashed border-2 bg-gradient-to-br from-amber-100 via-amber-50 to-white dark:from-amber-900/30 dark:via-amber-950/20 dark:to-transparent shadow-md border-l-4 border-l-amber-400">
                <CardHeader className="py-2 px-3">
                  <CardTitle className="text-xs flex items-center gap-1.5">
                    <Scale className="h-3.5 w-3.5 text-amber-500" />
                    Volume Pricing Tiers
                    <span className="text-muted-foreground font-normal">
                      {ing.moqTiers && ing.moqTiers.length > 0 && `(${ing.moqTiers.length} tiers)`}
                    </span>
                    <span className="bg-amber-100 text-amber-700 text-[10px] px-1.5 py-0.5 rounded font-medium uppercase tracking-wider">Tool</span>
                    <InfoTooltip
                      text="Set lower cost-per-mg when ordering larger quantities. The calculator auto-selects the right tier based on total order volume across all SKUs. Example: $0.70/mg at 1kg, $0.55/mg at 5kg. If no tier qualifies, the base costPerMg is used."
                      label="MOQ Pricing Tiers"
                    />
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 pt-0 pb-3 px-3">
                  <p className="text-[10px] text-muted-foreground">
                    Lower cost-per-mg when ordering larger quantities. Auto-selected based on order volume.
                  </p>
                  {ing.moqTiers.length === 0 && (
                    <p className="text-[10px] text-amber-600 bg-amber-50 rounded p-1.5">
                      No tiers yet. Click Add Tier to set volume discounts.
                    </p>
                  )}
                  {ing.moqTiers.map((tier, idx) => (
                    <div key={idx} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center">
                      <div className="space-y-0.5">
                        <Label htmlFor={`moq-min-${ing.id}-${idx}`} className="text-[10px] text-muted-foreground">
                          Min Order (mg)
                          <FieldHelp
                            label="MOQ Tier Minimum Order (mg)"
                            meaning="The minimum total milligrams of this ingredient that must be ordered to qualify for this tier's discounted cost."
                            formula={`Tier ${idx + 1}: ≥ ${tier.minOrderMg.toLocaleString()} mg qualifies\nTotal mg ordered = Σ(mg/unit × units/pack × order qty) across all SKUs using this ingredient.`}
                            context="Tiers are evaluated highest-first. If your total order volume meets or exceeds this threshold, the tier's costPerMg is used instead of the base rate. If no tier qualifies, the base costPerMg applies."
                            example="1,000,000 mg (1 kg) minimum for a bulk discount tier."
                          />
                        </Label>
                        <Input
                          id={`moq-min-${ing.id}-${idx}`}
                          type="number"
                          inputMode="decimal"
                          value={tier.minOrderMg}
                          onChange={(e) => {
                            const newTiers = [...ing.moqTiers];
                            newTiers[idx] = { ...tier, minOrderMg: Math.max(0, Number(e.target.value)) };
                            updateIngredient(ing.id, { moqTiers: newTiers });
                          }}
                          className="h-7 text-xs"
                          aria-label={`MOQ tier ${idx + 1} minimum order milligrams for ${ing.name || 'new ingredient'}`}
                        />
                      </div>
                      <div className="space-y-0.5">
                        <Label htmlFor={`moq-cost-${ing.id}-${idx}`} className="text-[10px] text-muted-foreground">
                          Cost / mg ($)
                          <FieldHelp
                            label="MOQ Tier Cost per Milligram"
                            meaning="The discounted cost per milligram for this ingredient when the minimum order threshold is met."
                            formula={`Tier ${idx + 1}: $${money3(tier.costPerMg)}/mg when ordering ≥ ${tier.minOrderMg.toLocaleString()} mg\nBase rate: $${money3(ing.costPerMg)}/mg`}
                            context="Must be less than or equal to the base costPerMg to represent a discount. If higher, the tier will never be selected because the base rate is always cheaper."
                            example="$0.00015/mg vs base $0.00020/mg = 25% discount at this volume."
                          />
                        </Label>
                        <Input
                          id={`moq-cost-${ing.id}-${idx}`}
                          type="number"
                          step="0.000001"
                          inputMode="decimal"
                          value={tier.costPerMg}
                          onChange={(e) => {
                            const newTiers = [...ing.moqTiers];
                            newTiers[idx] = { ...tier, costPerMg: Math.max(0, Number(e.target.value)) };
                            updateIngredient(ing.id, { moqTiers: newTiers });
                          }}
                          className="h-7 text-xs"
                          aria-label={`MOQ tier ${idx + 1} cost per milligram for ${ing.name || 'new ingredient'}`}
                        />
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive h-7 self-end"
                        onClick={() => {
                          const newTiers = ing.moqTiers.filter((_, i) => i !== idx);
                          updateIngredient(ing.id, { moqTiers: newTiers });
                        }}
                        aria-label={`Remove MOQ tier ${idx + 1} for ${ing.name || 'new ingredient'}`}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs w-full"
                    onClick={() => {
                      const newTiers = [...ing.moqTiers, { minOrderMg: 1000, costPerMg: ing.costPerMg * 0.9 }];
                      updateIngredient(ing.id, { moqTiers: newTiers });
                    }}
                  >
                    <Plus className="h-3 w-3 mr-1" /> Add Tier
                  </Button>
                </CardContent>
              </Card>
            </div>
            );
          })}

          {/* CSV Bulk Import */}
          <div className="flex items-center gap-2 py-1">
            <div className="h-0.5 flex-1 bg-gradient-to-r from-blue-300 to-transparent" />
            <span className="text-xs font-bold text-blue-600 uppercase tracking-wider bg-blue-100 px-2 py-0.5 rounded">Import &amp; Pricing Tools</span>
            <div className="h-0.5 flex-1 bg-gradient-to-l from-blue-300 to-transparent" />
          </div>
          <CsvImportSection
            existingIngredients={state.ingredients}
            unitSystem={state.unitSystem}
            setIngredients={setIngredients}
          />

          {/* Ingredient Result Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3">
            <FormulaTooltip
              label="Blended Ingredient Cost / Pack"
              formula={`Σ(ingredient mg × units/pack × effective $/mg) = ${money3(result.avgIngCostPerPack)}`}
              meaning="Weighted-average ingredient cost per pack across all SKUs in the order, using MOQ-tier-adjusted costs."
              context={`Order-based weighted average. If no order quantities are set, this is $0.\nFormula: total ingredient cost / total packs = ${money3(result.avgIngCostPerPack)}`}
            >
              <Card className="cursor-help">
                <CardContent className="p-3">
                  <div className="text-xs text-muted-foreground">Blended Ingredient Cost / Pack</div>
                  <div className="text-xl font-bold tabular-nums">{money3(result.avgIngCostPerPack)}</div>
                </CardContent>
              </Card>
            </FormulaTooltip>

            <FormulaTooltip
              label="Blended COGS / Pack"
              formula={`Ingredients (${money3(result.avgIngCostPerPack)}) + Packaging (${money3(result.totalPackagingCostPerPack)}) = ${money3(result.cogsPerPack)}`}
              meaning="Cost of Goods Sold per pack: the total direct cost to produce one pack."
              context={`COGS = direct materials (ingredients) + direct packaging. Does not include overhead, shipping, or taxes.\nIf order quantity is 0, COGS is $0.`}
            >
              <Card className="cursor-help">
                <CardContent className="p-3">
                  <div className="text-xs text-muted-foreground">Blended COGS / Pack</div>
                  <div className="text-xl font-bold tabular-nums">{money3(result.cogsPerPack)}</div>
                </CardContent>
              </Card>
            </FormulaTooltip>

            <FormulaTooltip
              label="Cost / mg"
              formula={`Total ingredient cost / Total mg per pack = ${money3(result.avgIngCostPerPack)} / ${result.totalMgPerPack.toFixed(2)} = ${money3(result.costPerMg)}`}
              meaning="Average cost per milligram of active ingredients across all ingredients and SKUs."
              context={`Useful for comparing ingredient efficiency between product formulations. Lower is better.\nIf total mg is 0 (no ingredients), this shows $0.`}
            >
              <Card className="cursor-help">
                <CardContent className="p-3">
                  <div className="text-xs text-muted-foreground">Cost / mg</div>
                  <div className="text-xl font-bold tabular-nums">{result.costPerMg > 0 ? money3(result.costPerMg) : "$0"}</div>
                </CardContent>
              </Card>
            </FormulaTooltip>

            <FormulaTooltip
              label="Cost / gram"
              formula={`Cost/mg × 1000 = ${money3(result.costPerMg)} × 1000 = ${money3(result.costPerGram)}`}
              meaning="Average cost per gram of active ingredients."
              context="Standard industry metric for comparing raw material costs. 1 gram = 1000 milligrams."
            >
              <Card className="cursor-help">
                <CardContent className="p-3">
                  <div className="text-xs text-muted-foreground">Cost / gram</div>
                  <div className="text-xl font-bold tabular-nums">{result.costPerGram > 0 ? money3(result.costPerGram) : "$0"}</div>
                </CardContent>
              </Card>
            </FormulaTooltip>

            <FormulaTooltip
              label="Total Weight / Unit"
              formula={`Σ(ingredient mg per unit) = ${state.unitSystem === 'mg' ? `${result.totalWeightPerUnit.toFixed(2)} mg` : `${toOz(result.totalWeightPerUnit).toFixed(4)} oz`}`}
              meaning="Sum of all ingredient weights in a single unit (one pill, capsule, or item)."
              context={`Does not include packaging weight. Used to verify formula density and for shipping weight calculations.\nCurrent unit system: ${state.unitSystem}.`}
            >
              <Card className="cursor-help bg-primary/5">
                <CardContent className="p-3">
                  <div className="text-xs text-muted-foreground">Total Weight / Unit</div>
                  <div className="text-xl font-bold tabular-nums">{fmtWeight(result.totalWeightPerUnit, state.unitSystem)}</div>
                </CardContent>
              </Card>
            </FormulaTooltip>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
