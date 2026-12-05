import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { InfoTooltip, FieldHelp } from "@/components/InfoTooltip";
import { FormulaTooltip } from "@/components/FormulaTooltip";
import type { SubscriptionPlanResult } from "@/types/calculator";

interface SubscriptionChartProps {
  plan: SubscriptionPlanResult;
}

export function SubscriptionChart({ plan }: SubscriptionChartProps) {
  const maxSubs = Math.max(...plan.months.map((m) => m.endingSubscribers), 1);
  const maxRev = Math.max(...plan.months.map((m) => m.monthlyRevenue), 1);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          Subscriber Growth & Revenue
          <InfoTooltip text="Top bar: subscriber count each month (ending subscribers). Bottom bar: monthly recurring revenue. Watch for the gap between the two — it reveals how churn is eating into your growth even as subscriber count rises. Subscriber counts are tracked fractionally internally and rounded for display." label="Subscriber Chart" />
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Subscribers */}
        <div className="space-y-0.5 mb-3">
          <div className="flex items-center gap-1">
            <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Subscribers</div>
            <FieldHelp
              label="Subscribers (Chart)"
              meaning="Ending subscriber count for each month, shown as a relative bar height."
              formula="endingSubscribers = starting + new - churn (fractional internally, rounded for display)"
              context="The tallest bar shows peak subscriber count. Watch for declining bars — that signals net subscriber loss (churn outpacing growth)."
            />
          </div>
          <div className="flex items-end gap-0.5 h-16">
            {plan.months.map((m, i) => {
              const pct = (m.endingSubscribers / maxSubs) * 100;
              return (
                <FormulaTooltip
                  key={`s-${i}`}
                  label={`${m.monthLabel} Subscribers`}
                  formula={`endingSubscribers = ${m.endingSubscribers.toLocaleString(undefined, { maximumFractionDigits: 1 })}\nstarting = ${m.startingSubscribers.toLocaleString(undefined, { maximumFractionDigits: 1 })}\n+new = ${m.newSubscribers.toLocaleString(undefined, { maximumFractionDigits: 1 })}\n-churn = ${m.churnedSubscribers.toLocaleString(undefined, { maximumFractionDigits: 1 })}`}
                  meaning={`Subscriber count at end of ${m.monthLabel}.`}
                  context={`${Math.round(m.endingSubscribers).toLocaleString()} subscribers. Revenue this month: $${m.monthlyRevenue.toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
                >
                  <div className="flex-1 flex flex-col items-center cursor-help">
                    <div
                      className="w-full bg-blue-500 rounded-t-sm min-h-[2px]"
                      style={{ height: `${Math.max(3, pct)}%` }}
                    />
                  </div>
                </FormulaTooltip>
              );
            })}
          </div>
          <div className="flex gap-0.5">
            {plan.months.slice(0, 12).map((m, i) => (
              <span key={`sl-${i}`} className="flex-1 text-center text-[8px] text-muted-foreground">
                {m.monthLabel.slice(0, 3)}
              </span>
            ))}
          </div>
        </div>

        {/* Revenue */}
        <div className="space-y-0.5">
          <div className="flex items-center gap-1">
            <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Monthly Revenue</div>
            <FieldHelp
              label="Monthly Revenue (Chart)"
              meaning="Monthly recurring revenue for each month, shown as a relative bar height."
              formula="monthlyRevenue = startingSubscribers × monthlyPrice"
              context="Revenue is based on starting subscribers (before growth/churn). The bar height reveals month-to-month revenue changes driven by subscriber growth or decline."
            />
          </div>
          <div className="flex items-end gap-0.5 h-16">
            {plan.months.map((m, i) => {
              const pct = (m.monthlyRevenue / maxRev) * 100;
              return (
                <FormulaTooltip
                  key={`r-${i}`}
                  label={`${m.monthLabel} Revenue`}
                  formula={`monthlyRevenue = ${m.startingSubscribers.toLocaleString(undefined, { maximumFractionDigits: 1 })} × $${plan.monthlyPrice.toFixed(2)}\n= $${m.monthlyRevenue.toLocaleString(undefined, { maximumFractionDigits: 2 })}`}
                  meaning={`Revenue in ${m.monthLabel}.`}
                  context={`Gross profit: $${m.monthlyGrossProfit.toLocaleString(undefined, { maximumFractionDigits: 0 })}. Cumulative: $${m.cumulativeRevenue.toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
                >
                  <div className="flex-1 flex flex-col items-center cursor-help">
                    <div
                      className="w-full bg-green-500 rounded-t-sm min-h-[2px]"
                      style={{ height: `${Math.max(3, pct)}%` }}
                    />
                  </div>
                </FormulaTooltip>
              );
            })}
          </div>
          <div className="flex gap-0.5">
            {plan.months.slice(0, 12).map((m, i) => (
              <span key={`rl-${i}`} className="flex-1 text-center text-[8px] text-muted-foreground">
                {m.monthLabel.slice(0, 3)}
              </span>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
