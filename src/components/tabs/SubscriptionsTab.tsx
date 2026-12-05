import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Plus, Trash2 } from "lucide-react";
import { FormulaTooltip } from "@/components/FormulaTooltip";
import { InfoTooltip, FieldHelp } from "@/components/InfoTooltip";
import { DesktopTable, MobileOnly } from "@/components/ResponsiveTable";
import type { SKU, SubscriptionPlan, SubscriptionSummary } from "@/types/calculator";
import { money3, money } from "@/lib/calculator";
import { SubscriptionChart } from "@/components/SubscriptionChart";

interface SubscriptionsTabProps {
  skus: SKU[];
  plans: SubscriptionPlan[];
  summary: SubscriptionSummary;
  addPlan: () => void;
  updatePlan: (id: string, patch: Partial<SubscriptionPlan>) => void;
  removePlan: (id: string) => void;
  addItem: (planId: string, skuId: string, skuName: string) => void;
  updateItem: (planId: string, skuId: string, patch: { packsPerMonth?: number }) => void;
  removeItem: (planId: string, skuId: string) => void;
}

function fmtSub(n: number): string {
  return Math.round(n).toLocaleString();
}

export function SubscriptionsTab({
  skus,
  plans,
  summary,
  addPlan,
  updatePlan,
  removePlan,
  addItem,
  updateItem,
  removeItem,
}: SubscriptionsTabProps) {
  const [expandedPlan, setExpandedPlan] = useState<string | null>(
    plans[0]?.id ?? null
  );

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <Card>
        <CardHeader>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-base">
                Subscription Revenue Dashboard
                <InfoTooltip text="Subscription projections model monthly recurring revenue (MRR) over 12 months. Each plan includes one or more SKUs that subscribers receive monthly. Growth rate adds new subscribers, churn rate removes them. COGS is calculated per subscriber based on the SKUs and quantities in their plan. Subscriber counts are kept fractional internally and rounded for display." label="Subscriptions" />
              </CardTitle>
              <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-secondary text-secondary-foreground">Optional</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">Model monthly recurring revenue, churn, and 12-month projections for subscription plans.</p>
          </div>
        </CardHeader>
        <CardContent>
          {plans.filter((p) => p.included).length === 0 ? (
            <div className="text-center text-muted-foreground py-4">No active subscription plans. Add a plan below.</div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              <FormulaTooltip
                label="Total MRR"
                formula={`Σ(plan.monthlyPrice × plan.startingSubscribers) across all included plans\n= ${money3(summary.totalMRR)}`}
                meaning="Monthly Recurring Revenue — the total subscription revenue you expect in month 1 across all active plans."
                context="MRR is the pulse of a subscription business. Track it month over month to gauge growth."
              >
                <Card className="cursor-help bg-primary/5">
                  <CardContent className="p-3">
                    <div className="text-xs text-muted-foreground">Total MRR</div>
                    <div className="text-xl font-bold tabular-nums">{money3(summary.totalMRR)}</div>
                  </CardContent>
                </Card>
              </FormulaTooltip>
              <FormulaTooltip
                label="Total ARR"
                formula={`Total MRR × 12\n= ${money3(summary.totalARR)}`}
                meaning="Annual Recurring Revenue — what your current MRR would generate over a full year if it stayed flat."
                context="ARR is the standard valuation metric for SaaS and subscription businesses. Investors often value at 3-10x ARR."
              >
                <Card className="cursor-help bg-primary/10">
                  <CardContent className="p-3">
                    <div className="text-xs text-muted-foreground">Total ARR</div>
                    <div className="text-xl font-bold tabular-nums">{money3(summary.totalARR)}</div>
                  </CardContent>
                </Card>
              </FormulaTooltip>
              <FormulaTooltip
                label="Starting Subscribers"
                formula={`Σ(plan.startingSubscribers) across all included plans\n= ${Math.round(summary.totalSubscribers).toLocaleString()}`}
                meaning="Total subscribers across all active plans at the start of month 1. Kept fractional internally; rounded for display."
                context="This is your baseline. Growth and churn compound from this number each month."
              >
                <Card className="cursor-help">
                  <CardContent className="p-3">
                    <div className="text-xs text-muted-foreground">Starting Subscribers</div>
                    <div className="text-xl font-bold tabular-nums">{Math.round(summary.totalSubscribers).toLocaleString()}</div>
                  </CardContent>
                </Card>
              </FormulaTooltip>
              <FormulaTooltip
                label="12-Month Revenue"
                formula={`Σ(monthlyRevenue) across all plans, months 1-12\n= ${money3(summary.combinedAnnualRevenue)}`}
                meaning="Cumulative subscription revenue over the full 12-month projection period."
                context="Shows total cash-in potential from subscriptions before any costs. Compare to your annual sales revenue to see subscription share."
              >
                <Card className="cursor-help bg-green-50 dark:bg-green-900/20">
                  <CardContent className="p-3">
                    <div className="text-xs text-muted-foreground">12-Mo Revenue</div>
                    <div className="text-xl font-bold tabular-nums">{money3(summary.combinedAnnualRevenue)}</div>
                  </CardContent>
                </Card>
              </FormulaTooltip>
              <FormulaTooltip
                label="Annual COGS"
                formula={`Σ(monthlyCOGS) across all plans, months 1-12\n= ${money3(summary.combinedAnnualCOGS)}`}
                meaning="Cumulative cost of goods sold for all subscription deliveries over 12 months."
                context="COGS per subscriber = Σ(SKU COGS × packsPerMonth) for all items in the plan. Includes ingredients and packaging at MOQ-tier pricing."
              >
                <Card className="cursor-help bg-red-50 dark:bg-red-900/20">
                  <CardContent className="p-3">
                    <div className="text-xs text-muted-foreground">12-Mo COGS</div>
                    <div className="text-xl font-bold tabular-nums">{money3(summary.combinedAnnualCOGS)}</div>
                  </CardContent>
                </Card>
              </FormulaTooltip>
              <FormulaTooltip
                label="Annual Gross Profit"
                formula={`12-Mo Revenue - 12-Mo COGS\n= ${money3(summary.combinedAnnualProfit)}`}
                meaning="Total subscription gross profit before overhead, commissions, marketing, and other operating costs."
                context="This is your subscription contribution margin. Positive means the subscription model itself is profitable at the unit level."
              >
                <Card className="cursor-help bg-blue-50 dark:bg-blue-900/20">
                  <CardContent className="p-3">
                    <div className="text-xs text-muted-foreground">12-Mo Gross Profit</div>
                    <div className="text-xl font-bold tabular-nums">{money3(summary.combinedAnnualProfit)}</div>
                  </CardContent>
                </Card>
              </FormulaTooltip>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Plan List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold">Subscription Plans</h3>
            <InfoTooltip text="A subscription plan defines what products subscribers receive, how much they pay monthly, and how the subscriber base grows or shrinks over time. You can create multiple plans (e.g., Basic, Premium, Family) with different product sets and pricing. Toggle the Include checkbox to include/exclude a plan from projections." label="Subscription Plans" />
          </div>
          <Button size="sm" variant="outline" onClick={addPlan}>
            <Plus className="h-4 w-4 mr-1" /> Add Plan
          </Button>
        </div>

        {plans.map((plan) => (
          <PlanEditor
            key={plan.id}
            plan={plan}
            skus={skus}
            isExpanded={expandedPlan === plan.id}
            onToggle={() => setExpandedPlan(expandedPlan === plan.id ? null : plan.id)}
            onUpdate={updatePlan}
            onRemove={removePlan}
            onAddItem={addItem}
            onUpdateItem={updateItem}
            onRemoveItem={removeItem}
          />
        ))}
      </div>

      {/* 12-Month Projection Tables */}
      {summary.plans.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              12-Month Projections
              <InfoTooltip text="Month-by-month breakdown showing subscriber growth, churn, revenue, COGS, and cumulative figures. Growth and churn compound monthly based on your plan settings. Starting subscribers carry forward as the next month's starting point. Subscriber counts are tracked fractionally internally and rounded for display." label="Projections" />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {summary.plans.map((plan) => (
              <div key={plan.planId} className="space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-sm font-semibold">{plan.planName}</h4>
                  <FormulaTooltip
                    label="Plan Metrics"
                    formula={`MRR = startingSubscribers × monthlyPrice = ${money3(plan.mrr)}\nARR = MRR × 12 = ${money3(plan.arr)}\nLTV = avgMonthlyProfit / (churnRate / 100) = ${money3(plan.ltv)}\nPayback = CAC / avgMonthlyProfit = ${isFinite(plan.paybackMonths) ? plan.paybackMonths.toFixed(1) : "N/A"} months`}
                    meaning="Key subscription metrics for this plan."
                    context="LTV / CAC ratio should be > 3x for a healthy subscription business. Payback under 12 months is ideal."
                  >
                    <span className="text-xs text-muted-foreground cursor-help">
                      MRR: {money3(plan.mrr)} · ARR: {money3(plan.arr)} · LTV: {money3(plan.ltv)} · Payback: {isFinite(plan.paybackMonths) ? plan.paybackMonths.toFixed(1) : "N/A"} mo
                    </span>
                  </FormulaTooltip>
                </div>
                <SubscriptionChart plan={plan} />

                <div className="overflow-x-auto rounded-lg border">
                  <DesktopTable>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-16">
                            Month
                            <InfoTooltip text="Calendar month of the projection (Jan–Dec). Month 1 uses starting subscribers as the base." label="Month" />
                          </TableHead>
                          <TableHead className="text-right">
                            Starting
                            <FieldHelp
                              label="Starting Subscribers"
                              meaning="Number of subscribers at the start of this month."
                              formula="previousMonth.endingSubscribers\n(carried forward from prior month)"
                              context="This is the base before growth and churn are applied. Tracked fractionally internally, rounded for display."
                            />
                          </TableHead>
                          <TableHead className="text-right text-green-600">
                            +New
                            <FieldHelp
                              label="New Subscribers"
                              meaning="Subscribers acquired this month through growth."
                              formula="startingSubscribers × (monthlyGrowthRate / 100)"
                              context="Growth compounds monthly: new subscribers from this month become part of next month's base. If growth rate is 5% and you have 100 subscribers, you gain 5 new ones."
                            />
                          </TableHead>
                          <TableHead className="text-right text-red-500">
                            –Churn
                            <FieldHelp
                              label="Churned Subscribers"
                              meaning="Subscribers who cancelled this month."
                              formula="startingSubscribers × (monthlyChurnRate / 100)"
                              context="Applied after new subscribers are added. Lower churn = more stable recurring revenue. Industry average for physical product subscriptions is 6–10%."
                            />
                          </TableHead>
                          <TableHead className="text-right">
                            Ending
                            <FieldHelp
                              label="Ending Subscribers"
                              meaning="Subscribers remaining at month end."
                              formula="startingSubscribers + newSubscribers – churnedSubscribers"
                              context="This becomes next month's starting count. Tracked fractionally internally, rounded for display."
                            />
                          </TableHead>
                          <TableHead className="text-right">
                            Revenue
                            <FieldHelp
                              label="Monthly Revenue"
                              meaning="Revenue from this plan in the month."
                              formula={`startingSubscribers × monthlyPrice ($${plan.monthlyPrice.toFixed(2)})`}
                              context="Based on subscribers at the start of the month (before growth/churn). Revenue is collected in cash flow after channel payment terms."
                            />
                          </TableHead>
                          <TableHead className="text-right">
                            COGS
                            <FieldHelp
                              label="Monthly COGS"
                              meaning="Cost of goods sold for subscription deliveries this month."
                              formula="startingSubscribers × cogsPerSubscriberMonth\ncogsPerSubscriberMonth = Σ(SKU COGS × packsPerMonth) for all items"
                              context="Includes ingredients (at annual-subscription MOQ-tier pricing) and packaging costs. In cash flow, COGS is delayed by lead time + max supplier payment days."
                            />
                          </TableHead>
                          <TableHead className="text-right">
                            Gross Profit
                            <FieldHelp
                              label="Monthly Gross Profit"
                              meaning="Profit before overhead and operating costs."
                              formula="monthlyRevenue – monthlyCOGS"
                              context="This is the per-plan contribution margin. Positive gross profit is required for the subscription model to be viable."
                            />
                          </TableHead>
                          <TableHead className="text-right">
                            Cum. Rev
                            <FieldHelp
                              label="Cumulative Revenue"
                              meaning="Running total of all revenue from month 1 through this month."
                              formula="Σ(monthlyRevenue) from month 1 to current"
                              context="Shows how total revenue builds over the year. Compare to your annual sales targets."
                            />
                          </TableHead>
                          <TableHead className="text-right">
                            Cum. Profit
                            <FieldHelp
                              label="Cumulative Profit"
                              meaning="Running total of all gross profit from month 1 through this month."
                              formula="Σ(monthlyGrossProfit) from month 1 to current"
                              context="The cumulative profit curve shows when the plan becomes cumulatively profitable."
                            />
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {plan.months.map((m) => (
                          <TableRow key={m.month}>
                            <TableCell className="font-medium">{m.monthLabel}</TableCell>
                            <TableCell className="text-right">{fmtSub(m.startingSubscribers)}</TableCell>
                            <TableCell className="text-right text-green-600">+{fmtSub(m.newSubscribers)}</TableCell>
                            <TableCell className="text-right text-red-500">-{fmtSub(m.churnedSubscribers)}</TableCell>
                            <TableCell className="text-right font-medium">{fmtSub(m.endingSubscribers)}</TableCell>
                            <TableCell className="text-right">{money(m.monthlyRevenue)}</TableCell>
                            <TableCell className="text-right">{money(m.monthlyCOGS)}</TableCell>
                            <TableCell className="text-right font-medium">{money(m.monthlyGrossProfit)}</TableCell>
                            <TableCell className="text-right">{money(m.cumulativeRevenue)}</TableCell>
                            <TableCell className="text-right">{money(m.cumulativeProfit)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </DesktopTable>

                  <MobileOnly>
                    <div className="space-y-3">
                      {plan.months.map((m) => (
                        <Card key={m.month} className="border-l-4 border-l-primary">
                          <CardContent className="p-3 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-sm">{m.monthLabel}</span>
                              <span className="text-xs text-muted-foreground">Ending: {fmtSub(m.endingSubscribers)}</span>
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <div>
                                <span className="text-muted-foreground">Starting:</span>{" "}
                                <FieldHelp label="Starting" meaning="Subscribers at month start." formula="previousMonth.endingSubscribers" context="Carried forward from prior month." />
                                {fmtSub(m.startingSubscribers)}
                              </div>
                              <div>
                                <span className="text-green-600">+New:</span>{" "}
                                <FieldHelp label="New" meaning="Subscribers acquired this month." formula="starting × (growthRate/100)" context="Compounds monthly." />
                                {fmtSub(m.newSubscribers)}
                              </div>
                              <div>
                                <span className="text-red-500">-Churn:</span>{" "}
                                <FieldHelp label="Churn" meaning="Subscribers lost this month." formula="starting × (churnRate/100)" context="Applied after new additions." />
                                {fmtSub(m.churnedSubscribers)}
                              </div>
                              <div>
                                <span className="text-muted-foreground">Revenue:</span>{" "}
                                <FieldHelp label="Revenue" meaning="Monthly subscription revenue." formula="starting × monthlyPrice" context="Based on starting subscriber count." />
                                {money(m.monthlyRevenue)}
                              </div>
                              <div>
                                <span className="text-muted-foreground">COGS:</span>{" "}
                                <FieldHelp label="COGS" meaning="Monthly cost of goods sold." formula="starting × cogsPerSubscriberMonth" context="Delayed in cash flow by lead time + supplier terms." />
                                {money(m.monthlyCOGS)}
                              </div>
                              <div>
                                <span className="font-medium">Gross Profit:</span>{" "}
                                <FieldHelp label="Gross Profit" meaning="Revenue minus COGS." formula="revenue - COGS" context="Before overhead and operating costs." />
                                {money(m.monthlyGrossProfit)}
                              </div>
                              <div>
                                <span className="text-muted-foreground">Cum. Rev:</span>{" "}
                                <FieldHelp label="Cum. Rev" meaning="Running total revenue." formula="Σ revenue month 1 to current" context="Tracks total cash-in potential." />
                                {money(m.cumulativeRevenue)}
                              </div>
                              <div>
                                <span className="font-medium">Cum. Profit:</span>{" "}
                                <FieldHelp label="Cum. Profit" meaning="Running total gross profit." formula="Σ gross profit month 1 to current" context="Shows when plan becomes cumulatively profitable." />
                                {money(m.cumulativeProfit)}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </MobileOnly>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function PlanEditor({
  plan,
  skus,
  isExpanded,
  onToggle,
  onUpdate,
  onRemove,
  onAddItem,
  onUpdateItem,
  onRemoveItem,
}: {
  plan: SubscriptionPlan;
  skus: SKU[];
  isExpanded: boolean;
  onToggle: () => void;
  onUpdate: (id: string, patch: Partial<SubscriptionPlan>) => void;
  onRemove: (id: string) => void;
  onAddItem: (planId: string, skuId: string, skuName: string) => void;
  onUpdateItem: (planId: string, skuId: string, patch: { packsPerMonth?: number }) => void;
  onRemoveItem: (planId: string, skuId: string) => void;
}) {
  const [selectedSkuId, setSelectedSkuId] = useState("");
  const availableSkus = skus.filter(
    (sku) => !plan.items.some((item) => item.skuId === sku.id)
  );

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        {/* Header row */}
        <div className="flex items-center gap-3 flex-wrap">
          <Checkbox
            checked={plan.included}
            onCheckedChange={(v) => onUpdate(plan.id, { included: !!v })}
            aria-label={`Include plan ${plan.name || 'Unnamed Plan'} in projections`}
          />
          <button onClick={onToggle} className="flex-1 text-left">
            <span className="font-semibold text-sm">{plan.name || "Unnamed Plan"}</span>
            <span className="text-xs text-muted-foreground ml-2">
              ${plan.monthlyPrice.toFixed(2)}/mo · {plan.startingSubscribers} subs · {plan.items.length} SKU{plan.items.length !== 1 ? "s" : ""}
            </span>
          </button>
          <Button size="sm" variant="ghost" className="text-destructive h-7" onClick={() => onRemove(plan.id)}
            aria-label={`Remove plan ${plan.name || plan.id}`}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>

        {isExpanded && (
          <div className="space-y-4 pt-2 border-t">
            {/* Plan settings */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
              <div className="space-y-1">
                <Label htmlFor={`plan-name-${plan.id}`} className="text-xs">
                  Plan Name
                  <InfoTooltip text="The name of this subscription tier that customers see (e.g., 'Basic Monthly', 'Premium Bundle', 'Family Plan'). This is for your reference only and does not affect calculations." label="Plan Name" />
                </Label>
                <Input id={`plan-name-${plan.id}`} value={plan.name} onChange={(e) => onUpdate(plan.id, { name: e.target.value })} className="h-8" />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`plan-price-${plan.id}`} className="text-xs">
                  Monthly Price ($)
                  <FieldHelp
                    label="Monthly Price"
                    meaning="The amount each subscriber pays every month for this plan."
                    context="This drives MRR and ARR. Set based on product value, target margins, and competitive positioning."
                  />
                </Label>
                <Input id={`plan-price-${plan.id}`} type="number" step="0.01" inputMode="decimal" value={plan.monthlyPrice} onChange={(e) => onUpdate(plan.id, { monthlyPrice: Number(e.target.value) })} className="h-8" />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`plan-subs-${plan.id}`} className="text-xs">
                  Starting Subscribers
                  <FieldHelp
                    label="Starting Subscribers"
                    meaning="How many subscribers you already have (or expect to launch with) at month 1."
                    context="This is your baseline — growth and churn are applied to this number going forward. Kept fractional internally, rounded for display."
                  />
                </Label>
                <Input id={`plan-subs-${plan.id}`} type="number" inputMode="decimal" value={plan.startingSubscribers} onChange={(e) => onUpdate(plan.id, { startingSubscribers: Math.max(0, Number(e.target.value)) })} className="h-8" />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`plan-growth-${plan.id}`} className="text-xs">
                  Growth Rate (%/mo)
                  <FieldHelp
                    label="Growth Rate"
                    meaning="The percentage of your existing subscriber base that joins as new subscribers each month."
                    formula="newSubscribers = startingSubscribers × (monthlyGrowthRate / 100)"
                    context="For example, 5% means if you have 100 subscribers, you gain 5 new ones next month. This compounds over time. Set to 0 for a flat projection."
                  />
                </Label>
                <Input id={`plan-growth-${plan.id}`} type="number" step="0.1" inputMode="decimal" value={plan.monthlyGrowthRate} onChange={(e) => onUpdate(plan.id, { monthlyGrowthRate: Number(e.target.value) })} className="h-8" />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`plan-churn-${plan.id}`} className="text-xs">
                  Churn Rate (%/mo)
                  <FieldHelp
                    label="Churn Rate"
                    meaning="The percentage of subscribers who cancel each month."
                    formula="churnedSubscribers = startingSubscribers × (monthlyChurnRate / 100)"
                    context="For example, 3% means 3 out of 100 subscribers leave each month. Lower churn = more stable revenue. Industry average for physical product subscriptions is 6–10%."
                  />
                </Label>
                <Input id={`plan-churn-${plan.id}`} type="number" step="0.1" inputMode="decimal" value={plan.monthlyChurnRate} onChange={(e) => onUpdate(plan.id, { monthlyChurnRate: Number(e.target.value) })} className="h-8" />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`plan-cac-${plan.id}`} className="text-xs">
                  CAC ($)
                  <FieldHelp
                    label="Customer Acquisition Cost"
                    meaning="How much you spend (marketing, ads, sales) to acquire one subscriber."
                    formula="paybackMonths = CAC / avgMonthlyProfit"
                    context="Used to calculate payback period: how many months of profit it takes to recover the acquisition cost. Lower CAC and higher LTV = better business model. LTV / CAC should be > 3x."
                  />
                </Label>
                <Input id={`plan-cac-${plan.id}`} type="number" step="0.01" inputMode="decimal" value={plan.cac} onChange={(e) => onUpdate(plan.id, { cac: Number(e.target.value) })} className="h-8" title="Customer Acquisition Cost" />
              </div>
            </div>

            {/* SKU items in plan */}
            <div className="space-y-2">
              <Label className="text-xs font-medium">
                Products in this plan
                <InfoTooltip text="Select which SKUs (products) are included in this subscription plan and how many packs each subscriber receives per month. COGS is calculated automatically from each SKU's ingredient and packaging costs. You can combine multiple SKUs into a single plan (product bundles)." label="Products in Plan" />
              </Label>
              {plan.items.length === 0 && (
                <p className="text-xs text-muted-foreground">No products added yet. Select an SKU below.</p>
              )}
              {plan.items.map((item) => (
                <div key={item.skuId} className="flex items-center gap-2">
                  <span className="text-sm flex-1">{item.skuName}</span>
                  <div className="flex items-center gap-2">
                    <Label htmlFor={`plan-item-qty-${plan.id}-${item.skuId}`} className="text-xs text-muted-foreground whitespace-nowrap">
                      packs/mo
                      <FieldHelp
                        label="Packs per Month"
                        meaning="How many packs of this product each subscriber receives per month."
                        formula="monthlyCOGS += (skuCogs + skuIngCost) × packsPerMonth"
                        context="For example, a 30-day supply = 1 pack/month. A 60-day supply = 0.5 packs/month. This directly affects COGS per subscriber and therefore gross profit."
                      />
                    </Label>
                    <Input id={`plan-item-qty-${plan.id}-${item.skuId}`} type="number" min={1} inputMode="decimal" value={item.packsPerMonth} onChange={(e) => onUpdateItem(plan.id, item.skuId, { packsPerMonth: Math.max(1, Number(e.target.value)) })} className="h-7 w-20" />
                  </div>
                  <Button size="sm" variant="ghost" className="text-destructive h-7" onClick={() => onRemoveItem(plan.id, item.skuId)}
                    aria-label={`Remove SKU ${item.skuName} from plan ${plan.name || plan.id}`}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              ))}

              {/* Add SKU to plan */}
              {availableSkus.length > 0 && (
                <div className="flex items-center gap-2 pt-1">
                  <Select value={selectedSkuId} onValueChange={setSelectedSkuId}>
                    <SelectTrigger className="h-7 w-48 text-xs" aria-label={`Select SKU to add to plan ${plan.name || plan.id}`}>
                      <SelectValue placeholder="Add SKU to plan..." />
                    </SelectTrigger>
                    <SelectContent>
                      {availableSkus.map((sku) => (
                        <SelectItem key={sku.id} value={sku.id}>{sku.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7"
                    disabled={!selectedSkuId}
                    onClick={() => {
                      const sku = skus.find((s) => s.id === selectedSkuId);
                      if (sku) {
                        onAddItem(plan.id, sku.id, sku.name);
                        setSelectedSkuId("");
                      }
                    }}
                    aria-label={`Add selected SKU to plan ${plan.name || plan.id}`}
                  >
                    <Plus className="h-3 w-3 mr-1" /> Add
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
