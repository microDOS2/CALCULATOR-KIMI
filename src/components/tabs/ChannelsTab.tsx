import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormulaTooltip } from "@/components/FormulaTooltip";
import { InfoTooltip, FieldHelp } from "@/components/InfoTooltip";
import type { CalculatorState, CalculationResult } from "@/types/calculator";
import { money3, pct } from "@/lib/calculator";
import { Truck, Receipt, Globe, Package, AlertTriangle, Container, Info } from "lucide-react";

interface ChannelsTabProps {
  state: CalculatorState;
  result: CalculationResult;
  updateState: (patch: Partial<CalculatorState>) => void;
  mode?: 'all' | 'b2c' | 'b2b';
}

interface ChannelCardProps {
  title: string;
  calc: CalculationResult["retail"];
  priceLabel: string;
  priceFormula: string;
  result: CalculationResult;
  extra?: React.ReactNode;
}

const ChannelCard = ({
  title,
  calc,
  priceLabel,
  priceFormula,
  result,
  extra,
}: ChannelCardProps) => (
  <Card>
    <CardHeader>
      <CardTitle className="text-sm">{title}</CardTitle>
    </CardHeader>
    <CardContent className="space-y-3">
      <FormulaTooltip
        label={`${title} Price`}
        formula={priceFormula}
        meaning={`The average selling price per pack through the ${title} channel.`}
        context={`Used to calculate revenue, gross profit, and all downstream margins. If this channel has 0 packs in the order composition, the price is $0.`}
      >
        <div className="flex justify-between items-center cursor-help">
          <span className="text-sm text-muted-foreground">{priceLabel}</span>
          <span className="font-bold tabular-nums">{money3(calc.price)}</span>
        </div>
      </FormulaTooltip>

      <FormulaTooltip
        label="Gross Margin %"
        formula={`GP / Price = ${money3(calc.gp)} / ${money3(calc.price)} = ${pct(calc.gm)}`}
        meaning="Percentage of revenue remaining after subtracting direct costs (COGS) only."
        context="Does not include overhead, shipping, taxes, or commissions. A key indicator of product-level profitability. If price is $0, margin is 0%."
      >
        <div className="flex justify-between items-center cursor-help">
          <span className="text-sm text-muted-foreground">Gross Margin %</span>
          <span className="font-medium tabular-nums">{pct(calc.gm)}</span>
        </div>
      </FormulaTooltip>

      <FormulaTooltip
        label="Revenue / Pack"
        formula={`Price per pack = ${money3(calc.price)}`}
        meaning="Total revenue received per pack sold through this channel before any deductions."
        context="Same as the channel price for a single pack. Used as the top-line in margin calculations."
      >
        <div className="flex justify-between items-center cursor-help">
          <span className="text-sm text-muted-foreground">Revenue / Pack</span>
          <span className="font-medium tabular-nums">{money3(calc.price)}</span>
        </div>
      </FormulaTooltip>

      <FormulaTooltip
        label="Gross Profit / Pack"
        formula={`Revenue − COGS = ${money3(calc.price)} − ${money3(result.cogsPerPack)} = ${money3(calc.gp)}`}
        meaning="Profit per pack before overhead, shipping, taxes, and commissions."
        context="The contribution margin before fixed and variable operating costs. If COGS exceeds price, this is negative."
      >
        <div className="flex justify-between items-center cursor-help">
          <span className="text-sm text-muted-foreground">Gross Profit / Pack</span>
          <span className="font-medium tabular-nums">{money3(calc.gp)}</span>
        </div>
      </FormulaTooltip>

      <FormulaTooltip
        label="Operating Profit / Pack"
        formula={`GP − Overhead − Shipping = ${money3(calc.gp)} − ${money3(title === "Retail" ? result.ohPerPackR : title === "Wholesale" ? result.ohPerPackW : result.ohPerPackD)} − ${title === "Retail" ? money3(result.shipPerPack) : title === "Wholesale" ? money3(result.shippingPerPackW) : money3(result.shippingPerPackD)} = ${money3(calc.op)}`}
        meaning="Profit per pack after deducting allocated overhead and per-channel shipping costs."
        context="This is your true per-pack profit for this channel. Negative means the channel loses money on each pack. If a channel is not included in overhead allocation, its overhead per pack is $0."
      >
        <div className="flex justify-between items-center cursor-help">
          <span className="text-sm text-muted-foreground">Operating Profit / Pack</span>
          <span className="font-medium tabular-nums">{money3(calc.op)}</span>
        </div>
      </FormulaTooltip>

      <FormulaTooltip
        label="Operating Margin %"
        formula={`OP / Price = ${money3(calc.op)} / ${money3(calc.price)} = ${pct(calc.om)}`}
        meaning="Percentage of revenue remaining after all variable and allocated fixed costs."
        context="The most comprehensive margin metric. Compare across channels to identify your most profitable path to market. If price is $0, margin is 0%."
      >
        <div className="flex justify-between items-center cursor-help">
          <span className="text-sm text-muted-foreground">Operating Margin %</span>
          <span className="font-medium tabular-nums">{pct(calc.om)}</span>
        </div>
      </FormulaTooltip>

      <FormulaTooltip
        label="Cost / Unit"
        formula={`COGS / Units per Pack = ${money3(result.cogsPerPack)} / ${result.weightedUnitsPerPack.toFixed(1)} = ${money3(calc.costPerUnit)}`}
        meaning="Average cost to produce one individual unit (pill, capsule, item)."
        context="COGS divided by the weighted average units per pack across the order. Useful for unit economics and competitive benchmarking. If units per pack is 0, this is $0."
      >
        <div className="flex justify-between items-center cursor-help">
          <span className="text-sm text-muted-foreground">Cost / Unit</span>
          <span className="font-medium tabular-nums">{money3(calc.costPerUnit)}</span>
        </div>
      </FormulaTooltip>

      <FormulaTooltip
        label="Profit / Unit"
        formula={`OP / Units per Pack = ${money3(calc.op)} / ${result.weightedUnitsPerPack.toFixed(1)} = ${money3(calc.profitPerUnit)}`}
        meaning="Average operating profit per individual unit after all costs."
        context="Operating profit divided by weighted average units per pack. Shows how much each individual item contributes to your bottom line."
      >
        <div className="flex justify-between items-center cursor-help">
          <span className="text-sm text-muted-foreground">Profit / Unit</span>
          <span className="font-medium tabular-nums">{money3(calc.profitPerUnit)}</span>
        </div>
      </FormulaTooltip>

      {extra}
    </CardContent>
  </Card>
);

export function ChannelsTab({ state, result, updateState, mode = 'all' }: ChannelsTabProps) {
  const showRetail = mode === 'b2c' || mode === 'all';
  const showWholesale = mode === 'b2b' || mode === 'all';
  const showDistributor = mode === 'b2b' || mode === 'all';
  const showTools = mode === 'b2c' || mode === 'all';

  const noChannelsSelected = !state.includeR && !state.includeW && !state.includeD;

  return (
    <div className="space-y-6">
      {/* Blank Slate Banner */}
      {noChannelsSelected && (
        <Card className="border-amber-300 bg-gradient-to-r from-amber-50 to-amber-100/50 dark:from-amber-950/20 dark:to-amber-900/10">
          <CardContent className="p-5">
            <div className="flex items-start gap-3">
              <Info className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="font-semibold text-amber-800 text-sm">Blank Slate — Choose Your Channels</h3>
                <p className="text-xs text-amber-700 leading-relaxed">
                  All sales channels start <strong>unchecked by design.</strong> You must consciously decide which channels to include in your model.
                  Check at least one channel below to begin. Each channel can be toggled independently at any time.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-base">
                Channel Configuration
                <InfoTooltip text="Channels are the paths through which your product reaches customers. Retail = direct to consumer at full price. Wholesale = selling to retailers who mark up your product. Distributor = selling through a middleman who sells to retailers. Each channel has a different price point and margin structure." label="Channel Configuration" />
              </CardTitle>
              <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-destructive/10 text-destructive">Required</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">Toggle which sales channels to include and set discount tiers. Price cascades: Retail → Wholesale → Distributor.</p>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 flex-wrap mb-6">
            {showRetail && (
            <Label className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox checked={state.includeR} onCheckedChange={(v) => updateState({ includeR: !!v })} aria-label="Include Retail channel" />
              Include Retail
              <FieldHelp
                label="Include Retail Channel"
                meaning="Direct-to-consumer sales at the full retail price you set."
                context="When enabled, retail revenue and profit are included in blended calculations, break-even, and PO analysis. When disabled, retail packs = 0 and all retail-dependent metrics are $0."
              />
            </Label>
            )}
            {showWholesale && (
            <Label className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox checked={state.includeW} onCheckedChange={(v) => updateState({ includeW: !!v })} aria-label="Include Wholesale channel" />
              Include Wholesale
              <FieldHelp
                label="Include Wholesale Channel"
                meaning="Sales to retailers at a discount from your retail price."
                context="Wholesale price = Retail × (1 − Wholesale Discount%). Enables wholesale profit, shipping, and overhead allocation. If disabled, wholesale packs and revenue are $0."
              />
            </Label>
            )}
            {showDistributor && (
            <Label className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox checked={state.includeD} onCheckedChange={(v) => updateState({ includeD: !!v })} aria-label="Include Distributor channel" />
              Include Distributor
              <FieldHelp
                label="Include Distributor Channel"
                meaning="Sales through a distribution middleman at a deeper discount."
                context="Distributor price = Wholesale × (1 − Distributor Discount%). Enables distributor profit, import duty, shipping, and overhead allocation. If disabled, distributor packs and revenue are $0."
              />
            </Label>
            )}
          </div>

          <div className={`grid gap-4 ${mode === 'b2b' ? 'grid-cols-1 md:grid-cols-2' : mode === 'b2c' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'}`}>
            {showRetail && (
            <ChannelCard
              title="Retail"
              calc={result.retail}
              priceLabel="Price = Retail"
              priceFormula={`Retail price as entered = ${money3(result.retail.price)}`}
              result={result}
              extra={
                <div className="pt-2 space-y-2 border-t">
                  <div className="flex items-center gap-2">
                    <Checkbox checked={state.includeShip} onCheckedChange={(v) => updateState({ includeShip: !!v })} aria-label="Include shipping in COGS" />
                    <span className="text-sm">Include shipping in COGS</span>
                    <InfoTooltip text="Master toggle: when enabled, shipping cost is subtracted from gross profit for all channels. Each channel has its own shipping cost — set in the Per-Channel Shipping card below. If disabled, all shipping costs are $0 for margin calculations." label="Include Shipping" />
                  </div>
                </div>
              }
            />)}

          {/* Per-Channel Shipping Costs — STANDALONE */}
          {state.includeShip && (
            <Card className="border-l-4 border-l-amber-400 shadow-md bg-gradient-to-br from-amber-50 via-white to-white dark:from-amber-950/20 dark:via-transparent dark:to-transparent">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Truck className="h-5 w-5 text-amber-500" />
                  Per-Channel Shipping Costs
                  <span className="bg-amber-100 text-amber-700 text-[10px] px-1.5 py-0.5 rounded font-medium uppercase tracking-wider">Required</span>
                  <InfoTooltip
                    text="Cost per PACK shipped — NOT per individual item, NOT per shipment/delivery. A 'pack' is one unit your customer buys. Example: a pallet costs $400 to ship and holds 200 packs = $2.00/pack. The carrier invoices you per pallet, but for margin analysis we allocate down to each pack."
                    label="Cost Per Pack Explained"
                  />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Retail — has default */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <Package className="h-3.5 w-3.5 text-indigo-500" />
                      <Label htmlFor="ship-retail" className="text-xs font-medium text-indigo-700">
                        Retail (Consumer Parcel)
                        <FieldHelp
                          label="Retail Shipping Cost per Pack"
                          meaning="Cost to ship one pack to an end consumer."
                          formula={`Current: ${money3(state.shippingPerPack)}/pack\nIf weight-based table is enabled, this flat rate is replaced by the table lookup: ${money3(result.shipPerPack)}`}
                          context="NOT per shipment — divide your total shipping invoice by packs in the shipment. Example: UPS $12.50 for 5 packs = $2.50/pack. Disabled when weight-based shipping table is active. Clamped to non-negative."
                          example="$2.50/pack for standard parcel shipping."
                        />
                      </Label>
                    </div>
                    <p className="text-[10px] text-muted-foreground">Individual packages to end consumers</p>
                    <Input
                      id="ship-retail"
                      type="number" min="0" step="0.01" inputMode="decimal" className="h-8"
                      value={state.shippingPerPack}
                      disabled={state.useShippingRateTable}
                      onChange={(e) => updateState({ shippingPerPack: Math.max(0, Number(e.target.value)) })}
                    />
                    {state.useShippingRateTable ? (
                      <span className="text-[10px] bg-sky-100 text-sky-700 px-1.5 py-0.5 rounded font-medium">Retail weight table active</span>
                    ) : (
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] bg-green-100 text-green-700 px-1.5 py-0.5 rounded font-medium">Default: $2.50</span>
                      </div>
                    )}
                  </div>

                  {/* Wholesale — must be defined */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <Container className="h-3.5 w-3.5 text-teal-500" />
                      <Label htmlFor="ship-wholesale" className="text-xs font-medium text-teal-700">
                        Wholesale (Pallet/Freight)
                        <FieldHelp
                          label="Wholesale Shipping Cost per Pack"
                          meaning="Cost to ship one pack to a wholesale buyer."
                          formula={`Current: ${money3(state.shippingPerPackW)}/pack\nWholesale operating profit = GP − overhead − ${money3(result.shippingPerPackW)}`}
                          context="NOT per pallet — divide pallet freight cost by packs per pallet. Example: $350 pallet / 144 packs = $2.43/pack. No default is provided; you must calculate this from your freight contracts. Clamped to non-negative."
                          example="$2.43/pack for LTL freight to retailers."
                        />
                      </Label>
                    </div>
                    <p className="text-[10px] text-muted-foreground">Pallets or large boxes to retailers</p>
                    <Input
                      id="ship-wholesale"
                      type="number" min="0" step="0.01" inputMode="decimal" className="h-8"
                      value={state.shippingPerPackW}
                      onChange={(e) => updateState({ shippingPerPackW: Math.max(0, Number(e.target.value)) })}
                      placeholder="Enter cost..."
                    />
                    {state.shippingPerPackW === 0 ? (
                      <div className="flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3 text-amber-500" />
                        <span className="text-[10px] text-amber-700 font-medium">Must be defined by user</span>
                      </div>
                    ) : (
                      <span className="text-[10px] bg-green-100 text-green-700 px-1.5 py-0.5 rounded font-medium">Set: {money3(state.shippingPerPackW)}/pack</span>
                    )}
                  </div>

                  {/* Distributor — must be defined */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <Container className="h-3.5 w-3.5 text-teal-700" />
                      <Label htmlFor="ship-distributor" className="text-xs font-medium text-teal-800">
                        Distributor (Freight/LTL)
                        <FieldHelp
                          label="Distributor Shipping Cost per Pack"
                          meaning="Cost to ship one pack to a distribution center."
                          formula={`Current: ${money3(state.shippingPerPackD)}/pack\nDistributor operating profit = GP − overhead − ${money3(result.shippingPerPackD)}`}
                          context="NOT per freight shipment — divide total freight by packs in the shipment. Example: $850 LTL / 500 packs = $1.70/pack. Distributor logistics often involve full truckloads or containers. No default provided. Clamped to non-negative."
                          example="$1.70/pack for regional DC freight."
                        />
                      </Label>
                    </div>
                    <p className="text-[10px] text-muted-foreground">Freight to distribution centers</p>
                    <Input
                      id="ship-distributor"
                      type="number" min="0" step="0.01" inputMode="decimal" className="h-8"
                      value={state.shippingPerPackD}
                      onChange={(e) => updateState({ shippingPerPackD: Math.max(0, Number(e.target.value)) })}
                      placeholder="Enter cost..."
                    />
                    {state.shippingPerPackD === 0 ? (
                      <div className="flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3 text-amber-500" />
                        <span className="text-[10px] text-amber-700 font-medium">Must be defined by user</span>
                      </div>
                    ) : (
                      <span className="text-[10px] bg-green-100 text-green-700 px-1.5 py-0.5 rounded font-medium">Set: {money3(state.shippingPerPackD)}/pack</span>
                    )}
                  </div>
                </div>

                {/* Summary bar */}
                <FormulaTooltip
                  label="Effective Shipping Costs Summary"
                  formula={`Retail: ${money3(result.shipPerPack)} (weight table: ${state.useShippingRateTable ? 'active' : 'inactive'})\nWholesale: ${money3(result.shippingPerPackW)}\nDistributor: ${money3(result.shippingPerPackD)}\nBlended: ${money3(result.bopp > 0 ? result.bgpp - result.bopp - result.ohPerPack : 0)}`}
                  meaning="Current per-pack shipping costs applied to each channel."
                  context="Retail uses the weight-based table when enabled, otherwise the flat rate. Wholesale and distributor always use their flat rates. These values feed into operating profit calculations."
                >
                  <div className="flex items-center gap-4 flex-wrap text-xs text-muted-foreground bg-primary/5 rounded p-2 mt-2 cursor-help">
                    <span className="font-medium">Effective shipping:</span>
                    <span>Retail: {money3(result.shipPerPack)}</span>
                    <span>Wholesale: {money3(result.shippingPerPackW)}</span>
                    <span>Distributor: {money3(result.shippingPerPackD)}</span>
                    {state.includeShip && (state.shippingPerPackW === 0 || state.shippingPerPackD === 0) && (
                      <span className="text-amber-600 font-medium flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        W/D shipping costs are $0 — set values above for accurate margins
                      </span>
                    )}
                  </div>
                </FormulaTooltip>
              </CardContent>
            </Card>
          )}

            {showWholesale && (<ChannelCard
              title="Wholesale"
              calc={result.wholesale}
              priceLabel="Retail − Discount"
              priceFormula={`Retail × (1 − Wholesale Discount%) = ${money3(result.retail.price)} × (1 − ${state.wDisc}%) = ${money3(result.wholesale.price)}`}
              result={result}
              extra={
                <div className="pt-2 space-y-2 border-t">
                  <div className="space-y-1">
                    <Label htmlFor="w-discount" className="text-xs text-muted-foreground">
                      Wholesale Discount %
                      <FieldHelp
                        label="Wholesale Discount %"
                        meaning="The percentage discount off retail price given to wholesale buyers."
                        formula={`Wholesale Price = Retail × (1 − Discount%)\nCurrent: ${money3(result.retail.price)} × (1 − ${state.wDisc}%) = ${money3(result.wholesale.price)}`}
                        context="Also known as 'keystone' at 50% (wholesale = 50% of retail). Clamped 0–100%. A 100% discount means $0 wholesale price and zero revenue."
                        example="50% = keystone pricing. 40% = typical wholesale margin."
                      />
                    </Label>
                    <Input id="w-discount" type="number" min="0" max="100" step="0.01" inputMode="decimal" className="h-7"
                      value={state.wDisc}
                      onChange={(e) => updateState({ wDisc: Math.min(100, Math.max(0, Number(e.target.value))) })} />
                    {state.wDisc === 50 && <span className="text-xs text-muted-foreground">Keystone pricing</span>}
                  </div>
                  <FormulaTooltip
                    label="Retailer Profit / Pack"
                    formula={`Retail Price − Wholesale Price = ${money3(result.retail.price)} − ${money3(result.wholesale.price)} = ${money3(result.retailerProfit)}`}
                    meaning="The gross profit a retailer makes per pack when buying at wholesale and selling at retail."
                    context="Shows how much margin your retail partners have. If too low, retailers may not stock your product. This is not your profit — it's the retailer's markup."
                  >
                    <div className="flex justify-between items-center cursor-help">
                      <span className="text-sm text-muted-foreground">Retailer Profit / Pack</span>
                      <span className="font-medium tabular-nums">{money3(result.retailerProfit)}</span>
                    </div>
                  </FormulaTooltip>
                </div>
              }
            />)}

            {showDistributor && (<ChannelCard
              title="Distributor"
              calc={result.distributor}
              priceLabel="Wholesale − Discount"
              priceFormula={`Wholesale × (1 − Distributor Discount%) = ${money3(result.wholesale.price)} × (1 − ${state.dDisc}%) = ${money3(result.distributor.price)}`}
              result={result}
              extra={
                <div className="pt-2 space-y-2 border-t">
                  <div className="space-y-1">
                    <Label htmlFor="d-discount" className="text-xs text-muted-foreground">
                      Distributor Discount %
                      <FieldHelp
                        label="Distributor Discount %"
                        meaning="The percentage discount off wholesale price given to distributors."
                        formula={`Distributor Price = Wholesale × (1 − Discount%)\nCurrent: ${money3(result.wholesale.price)} × (1 − ${state.dDisc}%) = ${money3(result.distributor.price)}`}
                        context="Applied after the wholesale discount, creating a double-discount cascade from retail. Clamped 0–100%. A 100% discount means $0 distributor price."
                        example="30% distributor discount on top of 40% wholesale = 58% off retail."
                      />
                    </Label>
                    <Input id="d-discount" type="number" min="0" max="100" step="0.01" inputMode="decimal" className="h-7"
                      value={state.dDisc}
                      onChange={(e) => updateState({ dDisc: Math.min(100, Math.max(0, Number(e.target.value))) })} />
                  </div>
                  <FormulaTooltip
                    label="Distributor Profit / Pack"
                    formula={`Wholesale Price − Distributor Price = ${money3(result.wholesale.price)} − ${money3(result.distributor.price)} = ${money3(result.distProfit)}`}
                    meaning="The gross profit a distributor makes per pack when buying at distributor price and selling at wholesale."
                    context="Shows the distributor's margin. If too low, distributors won't carry your product. This is the middleman's markup, not your profit."
                  >
                    <div className="flex justify-between items-center cursor-help">
                      <span className="text-sm text-muted-foreground">Distributor Profit / Pack</span>
                      <span className="font-medium tabular-nums">{money3(result.distProfit)}</span>
                    </div>
                  </FormulaTooltip>
                  {/* Import Duty */}
                  <div className="space-y-1 pt-1">
                    <Label htmlFor="d-import-duty" className="text-xs text-muted-foreground">
                      Import Duty %
                      <FieldHelp
                        label="Distributor Import Duty %"
                        meaning="Regulatory import duty rate applied to the distributor's cost basis."
                        formula={`Import Duty = Distributor Price × Duty% = ${money3(result.distributor.price)} × ${state.distributorImportDutyRate}% = ${money3(result.distributorImportDuty)}\nTotal Distributor Cost = COGS + Duty = ${money3(result.distributorCostWithDuty)}`}
                        context="A regulatory cost borne by the distributor, shown as a separate line item. Applied to the distributor price (not COGS). If 0%, no duty is charged. Clamped to non-negative."
                        example="5% import duty on a $20 distributor price = $1.00 duty."
                      />
                    </Label>
                    <div className="flex items-center gap-2">
                      <Input id="d-import-duty" type="number" step="0.01" inputMode="decimal" className="w-20 h-7"
                        value={state.distributorImportDutyRate}
                        onChange={(e) => updateState({ distributorImportDutyRate: Math.max(0, Number(e.target.value)) })} />
                      {state.distributorImportDutyRate > 0 && (
                        <span className="text-xs text-muted-foreground">
                          Duty: {money3(result.distributorImportDuty)} | Cost: {money3(result.distributorCostWithDuty)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              }
            />)}
          </div>

          {showTools && (<>
          {/* Advanced Tool Cards */}
          <div className="flex items-center gap-2 py-1 mt-2">
            <div className="h-0.5 flex-1 bg-gradient-to-r from-sky-300 via-emerald-300 to-transparent" />
            <span className="text-xs font-bold text-sky-600 uppercase tracking-wider bg-sky-100 px-2 py-0.5 rounded">Shipping &amp; Tax Tools</span>
            <div className="h-0.5 flex-1 bg-gradient-to-l from-emerald-300 via-sky-300 to-transparent" />
          </div>

          {/* Weight-Based Shipping Rates */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            <Card className="border-dashed border-2 bg-gradient-to-br from-sky-100 via-sky-50 to-white dark:from-sky-900/30 dark:via-sky-950/20 dark:to-transparent shadow-md border-l-4 border-l-sky-400">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Truck className="h-5 w-5 text-sky-500" />
                  Weight-Based Shipping Rates (Retail)
                  <span className="bg-sky-100 text-sky-700 text-[10px] px-1.5 py-0.5 rounded font-medium uppercase tracking-wider">Retail Tool</span>
                  <InfoTooltip
                    text="Carrier-like retail pricing based on total package weight (ingredients + all packaging layers). When enabled, the table replaces only the retail flat rate. Wholesale and distributor continue using their editable flat per-pack rates above."
                    label="Retail Weight-Based Shipping"
                  />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <div className="flex items-center gap-2">
                  <Checkbox
                    checked={state.useShippingRateTable}
                    onCheckedChange={(v) => updateState({ useShippingRateTable: !!v })}
                    aria-label="Enable retail weight-based shipping rates"
                  />
                  <span className="text-sm font-medium">
                    Enable retail weight-based rates
                    <FieldHelp
                      label="Enable Weight-Based Rates"
                      meaning="Replace the flat retail shipping rate with a tiered lookup based on total package weight."
                      context="When ON: retail shipping = lookup(total weight in grams) from the bracket table below. The flat retail rate is ignored. Wholesale and distributor still use their flat rates. When OFF: retail shipping = the flat rate set above."
                    />
                  </span>
                </div>
                {state.useShippingRateTable && (
                  <>
                    <div className="text-xs text-muted-foreground bg-primary/5 rounded p-2">
                      Package weight: <strong>{(result.totalUnitWeightPerPack).toFixed(1)}g</strong> → Current retail rate: <strong>{money3(result.shipPerPack)}</strong>
                    </div>
                    {state.shippingRateBrackets.length > 0 && result.totalUnitWeightPerPack > Math.max(...state.shippingRateBrackets.map((b) => b.maxWeightGrams)) && (
                      <div className="flex items-start gap-2 rounded bg-amber-50 p-2 text-xs text-amber-800" role="status" aria-live="polite">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                        This pack exceeds the highest bracket. The last bracket rate is being applied; add a higher bracket or obtain a carrier quote.
                      </div>
                    )}
                    <div className="space-y-1.5">
                      {state.shippingRateBrackets.map((bracket, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <div className="space-y-0.5">
                            <Label htmlFor={`ship-bracket-weight-${idx}`} className="text-[10px] text-muted-foreground sr-only">
                              Max Weight (g)
                              <FieldHelp
                                label={`Bracket ${idx + 1} Max Weight`}
                                meaning={`Maximum package weight in grams for this shipping bracket. Packages up to this weight qualify for this rate.`}
                                formula={`If total weight ≤ ${bracket.maxWeightGrams}g, cost = ${money3(bracket.cost)}\nSorted ascending; first matching bracket wins.`}
                                context="Total weight = ingredient weight + packaging weight in grams. If your pack exceeds all brackets, the highest bracket's rate is used (with a warning)."
                                example="500g max for first-class mail, 1000g for priority."
                              />
                            </Label>
                            <Input
                              id={`ship-bracket-weight-${idx}`}
                              type="number" step="1" inputMode="decimal" className="w-20 h-7 text-xs"
                              value={bracket.maxWeightGrams}
                              onChange={(e) => {
                                const newBrackets = [...state.shippingRateBrackets];
                                newBrackets[idx] = { ...bracket, maxWeightGrams: Math.max(1, Number(e.target.value)) };
                                updateState({ shippingRateBrackets: newBrackets });
                              }}
                              aria-label={`Shipping bracket ${idx + 1} maximum weight in grams`}
                            />
                          </div>
                          <span className="text-xs text-muted-foreground">g =</span>
                          <div className="space-y-0.5">
                            <Label htmlFor={`ship-bracket-cost-${idx}`} className="text-[10px] text-muted-foreground sr-only">
                              Cost ($)
                              <FieldHelp
                                label={`Bracket ${idx + 1} Shipping Cost`}
                                meaning={`The shipping cost per pack for packages up to the max weight of this bracket.`}
                                formula={`Weight ≤ ${bracket.maxWeightGrams}g → $${money3(bracket.cost)}/pack`}
                                context="This is the per-pack rate, not per shipment. Higher weight brackets should generally have higher costs to reflect carrier pricing. Clamped to non-negative."
                                example="$5.00 for packages up to 500g, $8.00 up to 1000g."
                              />
                            </Label>
                            <Input
                              id={`ship-bracket-cost-${idx}`}
                              type="number" step="0.01" inputMode="decimal" className="w-16 h-7 text-xs"
                              value={bracket.cost}
                              onChange={(e) => {
                                const newBrackets = [...state.shippingRateBrackets];
                                newBrackets[idx] = { ...bracket, cost: Math.max(0, Number(e.target.value)) };
                                updateState({ shippingRateBrackets: newBrackets });
                              }}
                              aria-label={`Shipping bracket ${idx + 1} cost in dollars`}
                            />
                          </div>
                          <span className="text-xs text-muted-foreground">$</span>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive h-7 text-xs"
                            onClick={() => {
                              const newBrackets = state.shippingRateBrackets.filter((_, i) => i !== idx);
                              updateState({ shippingRateBrackets: newBrackets });
                            }}
                            aria-label={`Remove shipping bracket ${idx + 1}`}
                          >
                            Remove
                          </Button>
                        </div>
                      ))}
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs w-full"
                        onClick={() => {
                          const last = state.shippingRateBrackets[state.shippingRateBrackets.length - 1];
                          const newBracket = last
                            ? { maxWeightGrams: last.maxWeightGrams + 500, cost: last.cost + 2 }
                            : { maxWeightGrams: 500, cost: 5 };
                          updateState({ shippingRateBrackets: [...state.shippingRateBrackets, newBracket] });
                        }}
                      >
                        + Add bracket
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Tax & Duty Configuration */}
            <Card className="border-dashed border-2 bg-gradient-to-br from-emerald-100 via-emerald-50 to-white dark:from-emerald-900/30 dark:via-emerald-950/20 dark:to-transparent shadow-md border-l-4 border-l-emerald-400">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Receipt className="h-5 w-5 text-emerald-500" />
                  Tax &amp; Duty
                  <span className="bg-emerald-100 text-emerald-700 text-[10px] px-1.5 py-0.5 rounded font-medium uppercase tracking-wider">Tool</span>
                  <InfoTooltip
                    text="Configure regulatory costs per channel. Sales tax applies to retail customer purchases. Import duty applies to distributor imports. Both are shown as separate line items so buyers see true total costs."
                    label="Tax & Duty"
                  />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                {/* Retail Sales Tax */}
                <div className="space-y-1.5">
                  <Label htmlFor="retail-sales-tax" className="text-xs font-medium flex items-center gap-1">
                    <Receipt className="h-3.5 w-3.5 text-muted-foreground" />
                    Retail Sales Tax %
                    <FieldHelp
                      label="Retail Sales Tax %"
                      meaning="The sales tax rate applied to the retail price for end consumers."
                      formula={`Tax Amount = Retail Price × Tax% = ${money3(result.retail.price)} × ${state.retailSalesTaxRate}% = ${money3(result.retailTaxAmount)}\nCustomer Pays = Retail + Tax = ${money3(result.retailPriceWithTax)}`}
                      context="Shown as a separate line item so customers see the true total. The tax is collected by you and remitted to the government — it is not your revenue. Clamped to non-negative. If 0%, no tax is applied."
                      example="8.25% tax on $57.50 = $4.74 tax. Customer pays $62.24."
                    />
                  </Label>
                  <div className="flex items-center gap-2">
                    <Input id="retail-sales-tax" type="number" step="0.01" inputMode="decimal" className="w-24 h-7"
                      value={state.retailSalesTaxRate}
                      onChange={(e) => updateState({ retailSalesTaxRate: Math.max(0, Number(e.target.value)) })} />
                    {state.retailSalesTaxRate > 0 && (
                      <span className="text-xs text-green-600">
                        Customer pays: {money3(result.retailPriceWithTax)}
                      </span>
                    )}
                  </div>
                </div>
                {/* Distributor Import Duty */}
                <div className="space-y-1.5">
                  <Label htmlFor="dist-import-duty-tax" className="text-xs font-medium flex items-center gap-1">
                    <Globe className="h-3.5 w-3.5 text-muted-foreground" />
                    Distributor Import Duty %
                    <FieldHelp
                      label="Distributor Import Duty %"
                      meaning="Import duty rate applied to the distributor's cost price."
                      formula={`Duty = Distributor Price × Duty% = ${money3(result.distributor.price)} × ${state.distributorImportDutyRate}% = ${money3(result.distributorImportDuty)}\nTotal Cost = COGS + Duty = ${money3(result.distributorCostWithDuty)}`}
                      context="A regulatory cost borne by the distributor. Applied to the distributor selling price (not COGS). Shown as a separate line item. If 0%, no duty is charged. Clamped to non-negative. This is the same field as the Import Duty % in the Distributor card above — both update the same value."
                      example="5% duty on $20 distributor price = $1.00 duty."
                    />
                  </Label>
                  <div className="flex items-center gap-2">
                    <Input id="dist-import-duty-tax" type="number" step="0.01" inputMode="decimal" className="w-24 h-7"
                      value={state.distributorImportDutyRate}
                      onChange={(e) => updateState({ distributorImportDutyRate: Math.max(0, Number(e.target.value)) })} />
                    {state.distributorImportDutyRate > 0 && (
                      <span className="text-xs text-green-600">
                        Duty: {money3(result.distributorImportDuty)} | Total: {money3(result.distributorCostWithDuty)}
                      </span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          </>)}
        </CardContent>
      </Card>
    </div>
  );
}
