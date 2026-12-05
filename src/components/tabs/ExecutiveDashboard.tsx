import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Package, DollarSign, Truck, Target, BarChart3, AlertTriangle, Sparkles, Users, AlertCircle } from "lucide-react";
import { InfoTooltip } from "@/components/InfoTooltip";
import { SanityChecks } from "@/components/SanityChecks";
import { AssumptionsAuditTrail } from "@/components/AssumptionsAuditTrail";
import type { CalculatorState, CalculationResult } from "@/types/calculator";
import { money, money3, pct } from "@/lib/calculator";
import { formatBenchmarkRange } from "@/lib/benchmarks";

interface ExecutiveDashboardProps {
  state: CalculatorState;
  result: CalculationResult;
}

function KPICard({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
  trend,
  benchmark,
  dataCalcKey,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ElementType;
  color: string;
  trend?: "up" | "down" | "neutral";
  benchmark?: string;
  dataCalcKey?: string;
}) {
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">{title}</p>
            <p className="text-2xl font-bold tabular-nums" data-calc-key={dataCalcKey}>{value}</p>
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          </div>
          <div className={`p-2 rounded-lg ${color}`}>
            <Icon className="h-5 w-5 text-white" />
          </div>
        </div>
        {benchmark && (
          <div className="mt-1 text-xs text-muted-foreground italic">
            Industry: {benchmark}
          </div>
        )}
        {trend && (
          <div className="mt-1 flex items-center gap-1">
            {trend === "up" ? (
              <TrendingUp className="h-3 w-3 text-green-500" />
            ) : trend === "down" ? (
              <TrendingDown className="h-3 w-3 text-red-500" />
            ) : null}
            <span className={`text-xs ${trend === "up" ? "text-green-600" : trend === "down" ? "text-red-600" : "text-muted-foreground"}`}>
              {trend === "up" ? "Positive" : trend === "down" ? "Attention needed" : "Stable"}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ChannelProfitability({ state, result }: { state: CalculatorState; result: CalculationResult }) {
  // Monthly packs per channel (from monthlyVolumes, not order quantities)
  const monthlyPacksR = state.skus.reduce(
    (sum, sku) => sum + (state.monthlyVolumes.find((v) => v.skuId === sku.id)?.qty ?? 0) * (sku.mixR / 100),
    0
  );
  const monthlyPacksW = state.skus.reduce(
    (sum, sku) => sum + (state.monthlyVolumes.find((v) => v.skuId === sku.id)?.qty ?? 0) * (sku.mixW / 100),
    0
  );
  const monthlyPacksD = state.skus.reduce(
    (sum, sku) => sum + (state.monthlyVolumes.find((v) => v.skuId === sku.id)?.qty ?? 0) * (sku.mixD / 100),
    0
  );

  // Per-channel marketing expenses (monthly totals)
  const marketingR = state.marketingEnabled
    ? state.marketingExpenses.filter((e) => e.channels.retail).reduce((s, e) => s + e.amount, 0)
    : 0;
  const marketingW = state.marketingEnabled
    ? state.marketingExpenses.filter((e) => e.channels.wholesale).reduce((s, e) => s + e.amount, 0)
    : 0;
  const marketingD = state.marketingEnabled
    ? state.marketingExpenses.filter((e) => e.channels.distributor).reduce((s, e) => s + e.amount, 0)
    : 0;

  // Total monthly shipping employee bonus (not per-channel; allocated by total monthly volume)
  const shipBonusTotal = state.shippingEmployeesEnabled
    ? state.shippingEmployees.reduce(
        (s, e) => s + (e.perItemBonusEnabled ? e.perItemBonus * result.totalMonthlyVolume : 0),
        0
      )
    : 0;

  // Commission results
  const commResults = result.commissionResults;
  const hasCommissionPayout = commResults.totalComm > 0;

  const channels = [
    {
      label: "Retail",
      color: "text-indigo-600",
      bgColor: "bg-indigo-50",
      gp: result.retail.gp,
      gm: result.retail.gm,
      ohPerPack: result.ohPerPackR,
      shipPerPack: result.shipPerPack,
      marketing: marketingR,
      monthlyPacks: monthlyPacksR,
      op: result.retail.op,
      enabled: state.includeR,
    },
    {
      label: "Wholesale",
      color: "text-teal-600",
      bgColor: "bg-teal-50",
      gp: result.wholesale.gp,
      gm: result.wholesale.gm,
      ohPerPack: result.ohPerPackW,
      shipPerPack: result.shippingPerPackW,
      marketing: marketingW,
      monthlyPacks: monthlyPacksW,
      op: result.wholesale.op,
      enabled: state.includeW,
    },
    {
      label: "Distributor",
      color: "text-teal-700",
      bgColor: "bg-teal-50",
      gp: result.distributor.gp,
      gm: result.distributor.gm,
      ohPerPack: result.ohPerPackD,
      shipPerPack: result.shippingPerPackD,
      marketing: marketingD,
      monthlyPacks: monthlyPacksD,
      op: result.distributor.op,
      enabled: state.includeD,
    },
  ];

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          Channel Profitability (Operating Profit)
          <InfoTooltip text="Shows gross profit, overhead allocation, shipping, marketing spend, and final operating profit per pack for each channel. Uses monthly volume for monthly expense totals. Operating profit is authoritative from the calculator (GP − OH − Shipping)." label="Channel Operating Profit" />
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4">
        <div className="space-y-3">
          {channels.map((ch) => (
            <div key={ch.label} className={`rounded-lg border p-3 ${ch.bgColor}`}>
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-bold">{ch.label}</p>
                <div className="text-right">
                  <p className={`text-lg font-bold ${ch.op > 0 ? "text-green-600" : "text-red-600"}`} data-calc-key={`dashboard-channel-op-${ch.label.toLowerCase()}`}>
                    {money3(ch.op)}
                  </p>
                  <p className="text-[10px] text-muted-foreground">op. profit / pack</p>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-center">
                <div>
                  <p className="text-[10px] text-muted-foreground">GP / pack</p>
                  <p className="text-sm font-medium text-green-600">{money3(ch.gp)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">Margin</p>
                  <p className="text-sm font-medium">{pct(ch.gm)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">OH / pack</p>
                  <p className="text-sm font-medium text-amber-600">{money3(-ch.ohPerPack)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">Ship / pack</p>
                  <p className="text-sm font-medium text-cyan-600">{money3(-ch.shipPerPack)}</p>
                </div>
                {ch.marketing > 0 && (
                  <div>
                    <p className="text-[10px] text-muted-foreground">Marketing/mo</p>
                    <p className="text-sm font-medium text-pink-600">-{money(ch.marketing)}</p>
                  </div>
                )}
                {ch.monthlyPacks > 0 && (
                  <div>
                    <p className="text-[10px] text-muted-foreground">Monthly Vol</p>
                    <p className="text-sm font-medium text-muted-foreground">{Math.round(ch.monthlyPacks).toLocaleString()}</p>
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Shipping employee bonus note */}
          {shipBonusTotal > 0 && (
            <div className="rounded-lg border border-cyan-200 bg-cyan-50 p-3">
              <p className="text-xs text-cyan-700 font-medium flex items-center gap-1">
                <Truck className="h-3.5 w-3.5" />
                Shipping Employee Bonus: {money(shipBonusTotal)}/mo (across all channels)
              </p>
            </div>
          )}

          {/* Commission note */}
          {hasCommissionPayout && (
            <div className="rounded-lg border border-orange-200 bg-orange-50 p-3">
              <p className="text-xs text-orange-700 font-medium flex items-center gap-1">
                <AlertTriangle className="h-3.5 w-3.5" />
                Commission Payout: {money(commResults.totalComm)}/mo ({pct(commResults.commPctGross)} of revenue)
              </p>
              <p className="text-[10px] text-orange-600 mt-1">
                Includes base salaries ({money(commResults.totalBaseSalary)}/mo) + variable commissions. Paid on B2B channels only.
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function ExecutiveDashboard({ state, result }: ExecutiveDashboardProps) {
  const topCost = result.costBreakdown.reduce((a, b) => (a.value > b.value ? a : b), result.costBreakdown[0]);
  const hasCampaigns = result.campaigns && result.campaigns.length > 0;
  const campaignEffect = result.campaignImpact?.netAnnualEffect ?? 0;
  const noChannels = !state.includeR && !state.includeW && !state.includeD;
  const noRevenue = result.brev === 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <BarChart3 className="h-6 w-6 text-primary" />
        <h2 className="text-xl font-bold">Executive Dashboard</h2>
      </div>

      <p className="text-sm text-muted-foreground">
        One-screen summary of your most critical business metrics. For investor meetings, bank applications, or partner discussions.
        <InfoTooltip text="All KPIs update in real-time as you adjust inputs across any tab. Use this view to quickly assess the health of your business model without navigating through individual tabs." label="Dashboard" />
      </p>

      {/* Empty state: no channels enabled */}
      {noChannels && (
        <Card className="border-amber-300 bg-gradient-to-r from-amber-50 to-amber-100/50 dark:from-amber-950/20 dark:to-amber-900/10">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-lg bg-amber-200">
                <AlertCircle className="h-6 w-6 text-amber-700" />
              </div>
              <div className="space-y-2 flex-1">
                <h3 className="font-semibold text-amber-800">No Sales Channels Enabled</h3>
                <p className="text-sm text-amber-700 leading-relaxed">
                  All channels (Retail, Wholesale, Distributor) are currently off. The calculator starts from a blank slate —
                  <strong> you must consciously choose which channels to include.</strong>
                </p>
                <p className="text-xs text-amber-600 pt-1 font-medium">
                  Go to the Channels tab (blue group) to enable your sales channels.
                </p>
                <p className="text-xs text-amber-600">
                  Tip: Enable at least one channel for the Dashboard to show meaningful calculations.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Channels enabled but no revenue yet */}
      {!noChannels && noRevenue && (
        <Card className="border-blue-200 bg-gradient-to-r from-blue-50 to-blue-100/50 dark:from-blue-950/20 dark:to-blue-900/10">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-blue-500 shrink-0" />
              <p className="text-sm text-blue-700">
                <strong>Channels are on but volume is 0.</strong> Set monthly volumes in the Product tab to see revenue calculations.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Sanity Checks — at top as a validation gate */}
      <SanityChecks result={result} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Blended Gross Margin"
          value={pct(result.bgmp)}
          subtitle="Across all active channels"
          icon={Target}
          color="bg-blue-500"
          trend={result.bgmp > 0.3 ? "up" : result.bgmp > 0.15 ? "neutral" : "down"}
          benchmark={formatBenchmarkRange("blendedGrossMargin")}
          dataCalcKey="dashboard-blended-gross-margin"
        />
        <KPICard
          title="Break-Even Revenue"
          value={money3(result.brev)}
          subtitle="Monthly revenue to cover costs"
          icon={DollarSign}
          color="bg-emerald-500"
          trend="neutral"
          dataCalcKey="dashboard-break-even-revenue"
        />
        <KPICard
          title="Monthly Volume"
          value={result.totalMonthlyVolume.toLocaleString()}
          subtitle="Total packs across all channels"
          icon={Package}
          color="bg-violet-500"
          trend={result.totalMonthlyVolume > 1000 ? "up" : "neutral"}
          dataCalcKey="dashboard-monthly-volume"
        />
        <KPICard
          title="COGS / Pack"
          value={money3(result.cogsPerPack)}
          subtitle="Cost to produce one pack"
          icon={Package}
          color="bg-orange-500"
          trend={result.cogsPerPack < result.retail.price * 0.5 ? "up" : "down"}
          dataCalcKey="dashboard-cogs-per-pack"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Retail GP"
          value={money3(result.retail.gp)}
          subtitle="Gross profit per pack"
          icon={DollarSign}
          color="bg-cyan-500"
          trend={result.retail.gp > 0 ? "up" : "down"}
          dataCalcKey="dashboard-retail-gp"
        />
        <KPICard
          title="Wholesale GP"
          value={money3(result.wholesale.gp)}
          subtitle="Gross profit per pack"
          icon={DollarSign}
          color="bg-indigo-500"
          trend={result.wholesale.gp > 0 ? "up" : "down"}
          dataCalcKey="dashboard-wholesale-gp"
        />
        <KPICard
          title="Distributor GP"
          value={money3(result.distributor.gp)}
          subtitle="Gross profit per pack"
          icon={DollarSign}
          color="bg-pink-500"
          trend={result.distributor.gp > 0 ? "up" : "down"}
          dataCalcKey="dashboard-distributor-gp"
        />
        <KPICard
          title="Retail Shipping / Pack"
          value={money3(result.shipPerPack)}
          subtitle="Per-unit logistics cost (retail)"
          icon={Truck}
          color="bg-amber-500"
          trend={result.shipPerPack < 5 ? "up" : "down"}
          benchmark={formatBenchmarkRange("shippingCostPerPack")}
          dataCalcKey="dashboard-retail-shipping"
        />
      </div>

      {/* Additional shipping KPIs for B2B channels */}
      {(state.includeW || state.includeD) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {state.includeW && (
            <KPICard
              title="Wholesale Shipping / Pack"
              value={money3(result.shippingPerPackW)}
              subtitle="Per-unit logistics cost (wholesale)"
              icon={Truck}
              color="bg-teal-500"
              trend={result.shippingPerPackW < 5 ? "up" : "down"}
              dataCalcKey="dashboard-wholesale-shipping"
            />
          )}
          {state.includeD && (
            <KPICard
              title="Distributor Shipping / Pack"
              value={money3(result.shippingPerPackD)}
              subtitle="Per-unit logistics cost (distributor)"
              icon={Truck}
              color="bg-teal-600"
              trend={result.shippingPerPackD < 5 ? "up" : "down"}
              dataCalcKey="dashboard-distributor-shipping"
            />
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Top Cost Driver</p>
                <p className="text-lg font-bold">{topCost?.name || "N/A"}</p>
                <p className="text-xs text-muted-foreground">{topCost ? money3(topCost.value) + " per pack" : ""}</p>
              </div>
              <div className="p-2 rounded-lg bg-red-500">
                <AlertTriangle className="h-5 w-5 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        {result.retailSalesTaxRate > 0 && (
          <Card>
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Retail Tax Impact</p>
                  <p className="text-lg font-bold">{result.retailSalesTaxRate}%</p>
                  <p className="text-xs text-muted-foreground">Customer pays {money3(result.retailPriceWithTax)}</p>
                </div>
                <div className="p-2 rounded-lg bg-slate-500">
                  <DollarSign className="h-5 w-5 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {hasCampaigns && (
          <Card>
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Campaign Effect</p>
                  <p className={`text-lg font-bold ${campaignEffect >= 0 ? "text-green-600" : "text-red-600"}`} data-calc-key="dashboard-campaign-effect">
                    {money3(campaignEffect)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {campaignEffect >= 0 ? "Net positive from promotions" : "Net negative from promotions"}
                  </p>
                </div>
                <div className="p-2 rounded-lg bg-purple-500">
                  <Sparkles className="h-5 w-5 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Override Cost KPI */}
        {(result.overrides?.totalOverrideCost ?? 0) > 0 && (
          <Card>
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Override Cost</p>
                  <p className="text-lg font-bold text-amber-600">
                    {money3(result.overrides?.totalOverrideCost ?? 0)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {state.overrides.filter((o) => o.enabled).length} active override{state.overrides.filter((o) => o.enabled).length !== 1 ? "s" : ""}
                  </p>
                </div>
                <div className="p-2 rounded-lg bg-emerald-500">
                  <Users className="h-5 w-5 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Affiliate Commission KPI */}
        {result.affiliate.enabled && (
          <Card>
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Affiliate Commission</p>
                  <p className="text-lg font-bold text-red-600">
                    {money3(result.affiliate.initialCommission)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {result.affiliate.commissionAsPercentOfRevenue.toFixed(1)}% of affiliate revenue
                  </p>
                </div>
                <div className="p-2 rounded-lg bg-indigo-500">
                  <Users className="h-5 w-5 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <ChannelProfitability state={state} result={result} />

      {/* D2: Assumptions Audit Trail */}
      <AssumptionsAuditTrail state={state} result={result} />
    </div>
  );
}
