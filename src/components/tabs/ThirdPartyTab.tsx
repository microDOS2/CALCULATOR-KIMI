import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Collapsible, CollapsibleContent, CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import type { ThirdPartyCompany } from "@/types/calculator";
import { InfoTooltip, FieldHelp } from "@/components/InfoTooltip";
import { FormulaTooltip, FormulaBadge } from "@/components/FormulaTooltip";
import { money } from "@/lib/calculator";

interface ThirdPartyTabProps {
  companies: ThirdPartyCompany[];
  updateCompany: (name: string, patch: Partial<ThirdPartyCompany>) => void;
  updateItem: (companyName: string, itemName: string, cost: number) => void;
}

export function ThirdPartyTab({ companies, updateCompany, updateItem }: ThirdPartyTabProps) {
  const [openMap, setOpenMap] = useState<Record<string, boolean>>({});
  const totalMonthly = companies.reduce((sum, c) =>
    c.included ? sum + c.items.reduce((s, i) => s + (Number(i.cost) || 0), 0) : sum, 0);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-base">
                Third Party Service Providers
                <InfoTooltip text="Third Party providers are external companies you hire to handle business functions — Sales, Operations, Fulfillment, Business Management, and Marketing. Each category has 25 line items of typical services. Check 'Include' to add that provider's total cost into your monthly overhead. Use this to model outsourced vs. in-house operations and understand their impact on per-pack profitability." label="Third Party" />
              </CardTitle>
              <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-secondary text-secondary-foreground">Optional</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">External service costs. Check Include to fold into monthly overhead. Affects per-pack profitability.</p>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-3">
            <FormulaTooltip
              label="Total Monthly (Included)"
              meaning="Sum of all third-party line item costs where the provider is marked 'Included'."
              formula="Sum over all included companies of Sum(item.cost)"
              context="Monthly scope. Only included companies contribute. Feeds into ohTotal when includeThirdParty is true."
            >
              <Card className="bg-muted/30 cursor-help">
                <CardContent className="p-3">
                  <div className="text-xs text-muted-foreground">Total Monthly (Included)</div>
                  <div className="text-xl font-bold tabular-nums">{money(totalMonthly)}</div>
                </CardContent>
              </Card>
            </FormulaTooltip>
            <FormulaTooltip
              label="Total Weekly"
              meaning="Included third-party costs expressed as a weekly average."
              formula="totalMonthly / 4.33"
              context="Weekly scope. 4.33 weeks per month average."
            >
              <Card className="bg-muted/30 cursor-help">
                <CardContent className="p-3">
                  <div className="text-xs text-muted-foreground">Total Weekly</div>
                  <div className="text-xl font-bold tabular-nums">{money(totalMonthly / 4.33)}</div>
                </CardContent>
              </Card>
            </FormulaTooltip>
            <FormulaTooltip
              label="Total Daily"
              meaning="Included third-party costs expressed as a daily average."
              formula="totalMonthly / 30.44"
              context="Daily scope. 30.44 days per month average."
            >
              <Card className="bg-muted/30 cursor-help">
                <CardContent className="p-3">
                  <div className="text-xs text-muted-foreground">Total Daily</div>
                  <div className="text-xl font-bold tabular-nums">{money(totalMonthly / 30.44)}</div>
                </CardContent>
              </Card>
            </FormulaTooltip>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {companies.map((company) => {
          const companyTotal = company.items.reduce((s, i) => s + (Number(i.cost) || 0), 0);
          const isOpen = openMap[company.name] ?? false;
          return (
            <Collapsible key={company.name} open={isOpen} onOpenChange={(v) => setOpenMap((p) => ({ ...p, [company.name]: v }))}>
              <CollapsibleTrigger className="flex items-center justify-between w-full p-3 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors">
                <div className="flex items-center gap-3">
                  <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                  <span className="font-medium text-sm">
                    {company.name}
                    <FieldHelp label={company.name} meaning={`${company.name} service provider category. Toggle Include to add its total cost to monthly overhead.`} context="Monthly scope. Included companies flow into ohTotal via calculator." />
                  </span>
                  {company.included && companyTotal > 0 && (
                    <span className="text-xs text-muted-foreground">
                      {money(companyTotal)}
                      <FormulaBadge
                        label={`${company.name} Total`}
                        meaning="Sum of all line item costs for this provider."
                        formula="Sum(item.cost) for all items in this company"
                        context="Monthly scope. Only included if the company toggle is on."
                      />
                    </span>
                  )}
                </div>
                <label className="flex items-center gap-2 text-sm cursor-pointer" onClick={(e) => e.stopPropagation()}>
                  <Checkbox checked={company.included} onCheckedChange={(v) => updateCompany(company.name, { included: !!v })} />
                  <span className="text-xs">Include</span>
                  <FieldHelp
                    label="Include Toggle"
                    meaning="Whether this provider's costs are included in monthly overhead."
                    formula="If included: companyTotal added to thirdPartyTotal, which feeds ohTotal"
                    context="Monthly scope. Affects per-pack overhead allocation and operating profit."
                  />
                </label>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="border rounded-b-lg border-t-0 p-3">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-12">
                            #
                            <FieldHelp label="Line Number" meaning="Sequential index for this service line item." />
                          </TableHead>
                          <TableHead>
                            Line Item
                            <FieldHelp label="Line Item" meaning="Descriptive name of the specific service or cost." context="Functional label only." />
                          </TableHead>
                          <TableHead className="text-right w-36">
                            Cost ($)
                            <FieldHelp
                              label="Monthly Cost"
                              meaning="Monthly cost of this specific service line item."
                              formula="Direct input. Added to companyTotal, which feeds thirdPartyTotal if included."
                              context="Monthly scope. Individual line item cost in dollars."
                            />
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {company.items.map((item, idx) => (
                          <TableRow key={item.name}>
                            <TableCell className="text-muted-foreground">{idx + 1}</TableCell>
                            <TableCell>
                              {item.name}
                              <FieldHelp label={item.name} meaning={`${item.name} — specific service within ${company.name}.`} context="Functional label only." />
                            </TableCell>
                            <TableCell className="text-right">
                              <Input type="number" step="0.01" min={0} value={item.cost}
                                onChange={(e) => updateItem(company.name, item.name, Number(e.target.value))}
                                className="h-8 w-32 ml-auto" />
                              <FormulaBadge
                                label={`${item.name} Cost`}
                                meaning="Monthly cost input for this line item."
                                formula={`Current value: ${money(item.cost)}`}
                                context="Monthly scope. Contributes to companyTotal when included."
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          );
        })}
      </div>
    </div>
  );
}
