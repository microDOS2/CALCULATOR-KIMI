import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import type { CalculationResult } from "@/types/calculator";
import { FormulaTooltip, FormulaBadge } from "@/components/FormulaTooltip";
import { InfoTooltip, FieldHelp } from "@/components/InfoTooltip";
import { money, money3 } from "@/lib/calculator";

interface POTabProps {
  result: CalculationResult;
}

export function POTab({ result }: POTabProps) {
  const { poLineItems, poGrandTotals, ohTotal, ohPerPackR, ohPerPackW, ohPerPackD, cogsPerPack, shipPerPack, shippingPerPackW, shippingPerPackD } = result;
  const [showOverhead, setShowOverhead] = useState(false);

  if (!poLineItems.length) {
    return (
      <Card>
        <CardHeader>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-base">
                Purchase Order Analysis
                <InfoTooltip text="Purchase Order (PO) Analysis shows the profitability of a specific order based on your Order Composition quantities. It breaks down profit by channel for each SKU line item and calculates the total gross profit of the order. Toggle 'Include Overhead' to see operating profit after overhead allocation." label="Purchase Order" />
              </CardTitle>
              <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-secondary text-secondary-foreground">Auto</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">Add order quantities in the Product tab to see PO analysis.</p>
          </div>
        </CardHeader>
        <CardContent className="p-6 text-center text-muted-foreground">
          Add quantities to the Order Composition to see Purchase Order analysis.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Toggle */}
      <Card className="border-l-4 border-l-amber-500 shadow-md bg-gradient-to-br from-white to-amber-50/40">
        <CardContent className="p-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h3 className="text-sm font-semibold flex items-center gap-2">
                Overhead Allocation View
                <InfoTooltip text="Toggle to show operating profit (gross profit minus overhead) instead of gross profit alone. When ON, each channel's profit is reduced by its proportional overhead share. This shows true profitability after accounting for fixed operational costs." label="Overhead Toggle" />
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                {showOverhead
                  ? "Showing OPERATING PROFIT (GP - Overhead). True profitability."
                  : "Showing GROSS PROFIT only (no overhead). Revenue minus COGS and shipping."}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground font-medium">GP Only</span>
              <Switch checked={showOverhead} onCheckedChange={setShowOverhead} />
              <span className="text-xs font-medium">Include Overhead</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Overhead Rate Card (visible when toggle is on) */}
      {showOverhead && (
        <Card className="border-l-4 border-l-rose-500 shadow-md bg-gradient-to-br from-white to-rose-50/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              Overhead Rates per Pack
              <Badge variant="outline" className="bg-rose-100 text-rose-700 border-rose-300 text-[10px]">ALLOCATED</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <FormulaTooltip
                label="Retail OH per Pack"
                meaning="Overhead cost allocated to each retail pack in this order."
                formula={`ohTotal / includedMonthlyVolume\n${money(ohTotal)} / (monthly packs with OH enabled) = ${money(ohPerPackR)}`}
                context="Only allocated if Retail channel overhead is enabled (ohR). Scoped to order-level analysis using monthly volume ratios."
              >
                <div>
                  <p className="text-lg font-bold text-indigo-700">{money(ohPerPackR)}</p>
                  <p className="text-[10px] text-muted-foreground">Retail / pack</p>
                </div>
              </FormulaTooltip>
              <FormulaTooltip
                label="Wholesale OH per Pack"
                meaning="Overhead cost allocated to each wholesale pack in this order."
                formula={`ohTotal / includedMonthlyVolume\n${money(ohTotal)} / (monthly packs with OH enabled) = ${money(ohPerPackW)}`}
                context="Only allocated if Wholesale channel overhead is enabled (ohW). Same total OH pool split by channel volume."
              >
                <div>
                  <p className="text-lg font-bold text-teal-700">{money(ohPerPackW)}</p>
                  <p className="text-[10px] text-muted-foreground">Wholesale / pack</p>
                </div>
              </FormulaTooltip>
              <FormulaTooltip
                label="Distributor OH per Pack"
                meaning="Overhead cost allocated to each distributor pack in this order."
                formula={`ohTotal / includedMonthlyVolume\n${money(ohTotal)} / (monthly packs with OH enabled) = ${money(ohPerPackD)}`}
                context="Only allocated if Distributor channel overhead is enabled (ohD). Same total OH pool split by channel volume."
              >
                <div>
                  <p className="text-lg font-bold text-teal-700">{money(ohPerPackD)}</p>
                  <p className="text-[10px] text-muted-foreground">Distributor / pack</p>
                </div>
              </FormulaTooltip>
              <FormulaTooltip
                label="Total Monthly Overhead"
                meaning="Sum of all fixed monthly overhead costs including manual overhead items and optionally third-party services."
                formula={`manualOhTotal + (includeThirdParty ? thirdPartyTotal : 0)\n= ${money(ohTotal)}`}
                context="Order-level scope. Includes all overhead line items from the Costs tab plus any included third-party providers."
              >
                <div>
                  <p className="text-lg font-bold text-rose-700">{money(ohTotal)}</p>
                  <p className="text-[10px] text-muted-foreground">Total Monthly OH</p>
                </div>
              </FormulaTooltip>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-base">
                Purchase Order Line Items
                <InfoTooltip text="Each line item shows one SKU in your order. Toggle overhead above to switch between Gross Profit (no overhead) and Operating Profit (with overhead)." label="PO Line Items" />
              </CardTitle>
              <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-secondary text-secondary-foreground">Auto-calculated</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {showOverhead
                ? "Operating Profit by channel (GP - Overhead allocation) for each SKU."
                : "Gross Profit by channel (Revenue - COGS - Shipping) for each SKU."}
            </p>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    SKU
                    <FieldHelp label="SKU" meaning="Stock Keeping Unit — the product variant being ordered." />
                  </TableHead>
                  <TableHead className="text-right">
                    Total Qty
                    <FieldHelp
                      label="Total Qty"
                      meaning="Number of packs ordered for this SKU across all channels."
                      formula="Entered in Product tab > Order Composition"
                      context="Order-level scope. Feeds into channel split via mixR/mixW/mixD percentages."
                    />
                  </TableHead>
                  <TableHead className="text-right">
                    {showOverhead ? (
                      <>
                        Retail Op. Profit
                        <FieldHelp
                          label="Retail Operating Profit"
                          meaning="Gross profit on retail channel sales for this line, minus allocated overhead."
                          formula="retailQty * (priceR - cogsPerPack - shipPerPackR) - retailOH"
                          context="Order-level scope. Shows true profitability after fixed cost allocation."
                        />
                      </>
                    ) : (
                      <>
                        Retail Profit
                        <FieldHelp
                          label="Retail Gross Profit"
                          meaning="Revenue minus COGS and shipping for the retail portion of this line item."
                          formula="retailQty * (priceR - cogsPerPack - shipPerPackR)"
                          context="Order-level scope. Does not include overhead allocation."
                        />
                      </>
                    )}
                  </TableHead>
                  <TableHead className="text-right">
                    {showOverhead ? (
                      <>
                        Wholesale Op. Profit
                        <FieldHelp
                          label="Wholesale Operating Profit"
                          meaning="Gross profit on wholesale channel sales for this line, minus allocated overhead."
                          formula="wholesaleQty * (priceW - cogsPerPack - shipPerPackW) - wholesaleOH"
                          context="Order-level scope. priceW = priceR * (1 - wDisc/100)."
                        />
                      </>
                    ) : (
                      <>
                        Wholesale Profit
                        <FieldHelp
                          label="Wholesale Gross Profit"
                          meaning="Revenue minus COGS and shipping for the wholesale portion of this line item."
                          formula="wholesaleQty * (priceW - cogsPerPack - shipPerPackW)"
                          context="Order-level scope. priceW = priceR * (1 - wDisc/100)."
                        />
                      </>
                    )}
                  </TableHead>
                  <TableHead className="text-right">
                    {showOverhead ? (
                      <>
                        Distributor Op. Profit
                        <FieldHelp
                          label="Distributor Operating Profit"
                          meaning="Gross profit on distributor channel sales for this line, minus allocated overhead."
                          formula="distributorQty * (priceD - cogsPerPack - shipPerPackD) - distributorOH"
                          context="Order-level scope. priceD = priceW * (1 - dDisc/100)."
                        />
                      </>
                    ) : (
                      <>
                        Distributor Profit
                        <FieldHelp
                          label="Distributor Gross Profit"
                          meaning="Revenue minus COGS and shipping for the distributor portion of this line item."
                          formula="distributorQty * (priceD - cogsPerPack - shipPerPackD)"
                          context="Order-level scope. priceD = priceW * (1 - dDisc/100)."
                        />
                      </>
                    )}
                  </TableHead>
                  {showOverhead && (
                    <>
                      <TableHead className="text-right text-rose-600">
                        OH Allocation
                        <FieldHelp
                          label="OH Allocation"
                          meaning="Total overhead cost allocated to this SKU line item across all channels."
                          formula="retailOH + wholesaleOH + distributorOH\n= (retailQty * ohPerPackR) + (wholesaleQty * ohPerPackW) + (distributorQty * ohPerPackD)"
                          context="Order-level scope. Proportional to each channel's pack volume."
                        />
                      </TableHead>
                    </>
                  )}
                  <TableHead className="text-right">
                    {showOverhead ? (
                      <>
                        Total Op. Profit
                        <FieldHelp
                          label="Total Operating Profit"
                          meaning="Sum of all channel operating profits for this SKU line item."
                          formula="retailOpProfit + wholesaleOpProfit + distributorOpProfit"
                          context="Order-level scope. True bottom-line profit after COGS, shipping, and overhead."
                        />
                      </>
                    ) : (
                      <>
                        Total GP
                        <FieldHelp
                          label="Total Gross Profit"
                          meaning="Sum of all channel gross profits for this SKU line item."
                          formula="retailProfit + wholesaleProfit + distributorProfit"
                          context="Order-level scope. Before overhead allocation."
                        />
                      </>
                    )}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {poLineItems.map((item) => (
                  <TableRow key={item.skuId}>
                    <TableCell>
                      {item.skuName}
                      <FormulaBadge
                        label={`${item.skuName} details`}
                        meaning="Per-SKU cost breakdown for this line item."
                        formula={`COGS/pack = ingredients + packaging = ${money3(cogsPerPack)}\nRetail ship/pack = ${money3(shipPerPack)}\nWholesale ship/pack = ${money3(shippingPerPackW)}\nDistributor ship/pack = ${money3(shippingPerPackD)}`}
                        context="Order-level scope. Ingredient costs use MOQ-tier effective pricing based on total order volume."
                      />
                    </TableCell>
                    <TableCell className="text-right">{item.totalQty.toLocaleString()}</TableCell>
                    <TableCell className="text-right">
                      {money(showOverhead ? item.retailOpProfit : item.retailProfit)}
                    </TableCell>
                    <TableCell className="text-right">
                      {money(showOverhead ? item.wholesaleOpProfit : item.wholesaleProfit)}
                    </TableCell>
                    <TableCell className="text-right">
                      {money(showOverhead ? item.distributorOpProfit : item.distributorProfit)}
                    </TableCell>
                    {showOverhead && (
                      <TableCell className="text-right text-rose-600 font-medium">
                        {money(item.totalOH)}
                      </TableCell>
                    )}
                    <TableCell className="text-right font-bold">
                      {money(showOverhead ? item.totalOpProfit : item.totalProfit)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell><strong>Grand Total</strong></TableCell>
                  <TableCell className="text-right">
                    <strong>{poGrandTotals.totalQty.toLocaleString()}</strong>
                    <FormulaBadge
                      label="Total Order Quantity"
                      meaning="Total packs across all SKUs and channels in this order."
                      formula="Sum of all line item totalQty values"
                      context="Order-level scope."
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <strong>{money(showOverhead ? poGrandTotals.retailOpProfit : poGrandTotals.retailProfit)}</strong>
                    <FormulaBadge
                      label="Retail Total"
                      formula={`Sum of all line item retail${showOverhead ? 'OpProfit' : 'Profit'}`}
                      context="Order-level scope."
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <strong>{money(showOverhead ? poGrandTotals.wholesaleOpProfit : poGrandTotals.wholesaleProfit)}</strong>
                    <FormulaBadge
                      label="Wholesale Total"
                      formula={`Sum of all line item wholesale${showOverhead ? 'OpProfit' : 'Profit'}`}
                      context="Order-level scope."
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <strong>{money(showOverhead ? poGrandTotals.distributorOpProfit : poGrandTotals.distributorProfit)}</strong>
                    <FormulaBadge
                      label="Distributor Total"
                      formula={`Sum of all line item distributor${showOverhead ? 'OpProfit' : 'Profit'}`}
                      context="Order-level scope."
                    />
                  </TableCell>
                  {showOverhead && (
                    <TableCell className="text-right text-rose-600 font-bold">
                      {money(poGrandTotals.totalOH)}
                      <FormulaBadge
                        label="Total OH Allocation"
                        formula="Sum of all line item totalOH"
                        context="Order-level scope. Total overhead charged against this order."
                      />
                    </TableCell>
                  )}
                  <TableCell className="text-right font-bold">
                    {money(showOverhead ? poGrandTotals.totalOpProfit : poGrandTotals.totalProfit)}
                    <FormulaBadge
                      label={`Grand Total ${showOverhead ? 'Operating Profit' : 'Gross Profit'}`}
                      formula={`Sum of all channel ${showOverhead ? 'operating profits' : 'gross profits'}`}
                      context="Order-level scope. Final profitability of this purchase order."
                    />
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        <FormulaTooltip
          label={showOverhead ? "Total Operating Profit from Order" : "Total GP from Order"}
          meaning={showOverhead ? "True order profitability after deducting overhead allocation." : "Order profitability before overhead deduction."}
          formula={showOverhead
            ? `Order GP - OH Allocation = ${money(poGrandTotals.totalProfit)} - ${money(poGrandTotals.totalOH)} = ${money(poGrandTotals.totalOpProfit)}`
            : `Sum of all line item profits = ${money(poGrandTotals.totalProfit)}`}
          context="Order-level scope."
        >
          <Card className="cursor-help border-l-2 border-l-green-500">
            <CardContent className="p-3">
              <div className="text-xs text-muted-foreground">
                {showOverhead ? "Total Operating Profit" : "Total GP from Order"}
              </div>
              <div className="text-xl font-bold tabular-nums">
                {money(showOverhead ? poGrandTotals.totalOpProfit : poGrandTotals.totalProfit)}
              </div>
            </CardContent>
          </Card>
        </FormulaTooltip>

        <FormulaTooltip
          label="Total Monthly Overhead"
          meaning="Sum of all fixed monthly overhead costs."
          formula={`Sum of all overhead items = ${money(ohTotal)}`}
          context="Monthly scope. From Costs tab overhead list plus included third-party providers."
        >
          <Card className="cursor-help">
            <CardContent className="p-3">
              <div className="text-xs text-muted-foreground">Total Monthly Overhead</div>
              <div className="text-xl font-bold tabular-nums">{money(ohTotal)}</div>
            </CardContent>
          </Card>
        </FormulaTooltip>

        {showOverhead ? (
          <FormulaTooltip
            label="OH Allocated to This Order"
            meaning="Portion of monthly overhead allocated to this specific order."
            formula={`Proportional OH based on order volume = ${money(poGrandTotals.totalOH)}`}
            context="Order-level scope. Each channel gets ohPerPack * channelQty."
          >
            <Card className="cursor-help border-l-2 border-l-rose-500">
              <CardContent className="p-3">
                <div className="text-xs text-rose-600 font-medium">OH Allocated to Order</div>
                <div className="text-xl font-bold tabular-nums text-rose-600">{money(poGrandTotals.totalOH)}</div>
              </CardContent>
            </Card>
          </FormulaTooltip>
        ) : (
          <FormulaTooltip
            label="Net Impact on Monthly Profit"
            meaning="What this order contributes to monthly profit after covering its share of overhead."
            formula={`Order GP - Overhead = ${money(poGrandTotals.totalProfit)} - ${money(ohTotal)} = ${money(poGrandTotals.totalProfit - ohTotal)}`}
            context="Approximate monthly scope. Assumes full monthly OH must be covered by this order."
          >
            <Card className="cursor-help">
              <CardContent className="p-3">
                <div className="text-xs text-muted-foreground">Net Impact</div>
                <div className="text-xl font-bold tabular-nums">{money(poGrandTotals.totalProfit - ohTotal)}</div>
              </CardContent>
            </Card>
          </FormulaTooltip>
        )}

        <FormulaTooltip
          label="Avg Cost / Unit"
          meaning="Average cost to produce one individual unit (not pack) in this order."
          formula={`Total COGS / Total Units = ${money(poGrandTotals.totalCOGS)} / ${poGrandTotals.totalUnits} = ${money3(poGrandTotals.avgCostPerUnit)}`}
          context="Order-level scope. Includes ingredients, packaging, and effective MOQ-tier pricing."
        >
          <Card className="cursor-help">
            <CardContent className="p-3">
              <div className="text-xs text-muted-foreground">Avg Cost / Unit</div>
              <div className="text-xl font-bold tabular-nums">{money3(poGrandTotals.avgCostPerUnit)}</div>
            </CardContent>
          </Card>
        </FormulaTooltip>

        <FormulaTooltip
          label={`Avg ${showOverhead ? "Op. Profit" : "Profit"} / Unit`}
          meaning={`Average ${showOverhead ? "operating" : "gross"} profit per individual unit in this order.`}
          formula={`Total ${showOverhead ? "Op. Profit" : "GP"} / Total Units = ${money(showOverhead ? poGrandTotals.totalOpProfit : poGrandTotals.totalProfit)} / ${poGrandTotals.totalUnits} = ${money3(showOverhead ? poGrandTotals.totalOpProfit / poGrandTotals.totalUnits : poGrandTotals.avgProfitPerUnit)}`}
          context="Order-level scope. Per-unit economics for this order composition."
        >
          <Card className="cursor-help">
            <CardContent className="p-3">
              <div className="text-xs text-muted-foreground">
                Avg {showOverhead ? "Op. Profit" : "Profit"} / Unit
              </div>
              <div className="text-xl font-bold tabular-nums">
                {money3(showOverhead ? poGrandTotals.totalOpProfit / poGrandTotals.totalUnits : poGrandTotals.avgProfitPerUnit)}
              </div>
            </CardContent>
          </Card>
        </FormulaTooltip>
      </div>
    </div>
  );
}
