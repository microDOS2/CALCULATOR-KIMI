import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Package, DollarSign, Truck, Target, BarChart3, AlertTriangle, Sparkles, Users, AlertCircle } from "lucide-react";
import { InfoTooltip, FieldHelp } from "@/components/InfoTooltip";
import { FormulaTooltip } from "@/components/FormulaTooltip";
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
  help,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ElementType;
  color: string;
  trend?: "up" | "down" | "neutral";
  benchmark?: string;
  dataCalcKey?: string;
  help?: { meaning: string; formula: string; context: string };
}) {
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wider flex items-center">
              {title}
              {help && (
                <FieldHelp
                  label={title}
                  meaning={help.meaning}
                  formula={help.formula}
                  context={help.context}
                />
              )}
            </p>
            {help ? (
              <FormulaTooltip
                label={title}
                meaning={help.meaning}
                formula={help.formula}
                context={help.context}
              >
                <p className="text-2xl font-bold tabular-nums cursor-help" data-calc-key={dataCalcKey}>{value}</p>
              </FormulaTooltip>
            ) : (
              <p className="text-2xl font-bold tabular-nums" data-calc-key={dataCalcKey}>{value}</p>
            )}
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

function ChannelMetric({
  label,
  value,
  help,
  dataCalcKey,
}: {
  label: string;
  value: React.ReactNode;
  help?: { meaning: string; formula: string; context: string };
  dataCalcKey?: string;
}) {
  return (
    <div>
      <p className="text-[10px] text-muted-foreground flex items-center justify-center gap-0.5">
        {label}
        {help && <FieldHelp label={label} meaning={help.meaning} formula={help.formula} context={help.context} />}
      </p>
      {help ? (
        <FormulaTooltip label={label} meaning={help.meaning} formula={help.formula} context={help.context}>
          <p className="text-sm font-medium cursor-help" data-calc-key={dataCalcKey}>{value}</p>
        </FormulaTooltip>
      ) : (
        <p className="text-sm font-medium" data-calc-key={dataCalcKey}>{value}</p>
      )}
    </div>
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
                  <FormulaTooltip
                    label={`${ch.label} Operating Profit / Pack`}
                    meaning="Profit remaining after deducting overhead and shipping from gross profit. This is the bottom-line profitability for this channel on a per-pack basis."
                    formula={`op = gp - ohPerPack - shipPerPack\n  = ${money3(ch.gp)} - ${money3(ch.ohPerPack)} - ${money3(ch.shipPerPack)}\n  = ${money3(ch.op)}`}
                    context={`${ch.op > 0 ? "Positive" : "Negative"} operating profit. ${ch.op > 0 ? "This channel contributes to covering fixed costs and generating profit." : "This channel loses money on every pack sold — review pricing or cost structure."} Range: can be negative (loss) to unbounded positive.`}
                  >
                    <p className={`text-lg font-bold cursor-help ${ch.op > 0 ? "text-green-600" : "text-red-600"}`} data-calc-key={`dashboard-channel-op-${ch.label.toLowerCase()}`}>
                      {money3(ch.op)}
                    </p>
                  </FormulaTooltip>
                  <p className="text-[10px] text-muted-foreground">op. profit / pack</p>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-center">
                <ChannelMetric
                  label="GP / pack"
                  value={<span className="text-green-600">{money3(ch.gp)}</span>}
                  help={{
                    meaning: "Gross profit per pack for this channel — revenue minus direct COGS (ingredients + packaging).",
                    formula: `gp = avgPrice - cogsPerPack\nRetail: ${money3(result.retail.price)} - ${money3(result.cogsPerPack)} = ${money3(result.retail.gp)}\nWholesale: ${money3(result.wholesale.price)} - ${money3(result.cogsPerPack)} = ${money3(result.wholesale.gp)}\nDistributor: ${money3(result.distributor.price)} - ${money3(result.cogsPerPack)} = ${money3(result.distributor.gp)}`,
                    context: `Positive = you earn more than direct production cost. Negative = each pack costs more to make than you sell it for. Must be > 0 for channel viability.`,
                  }}
                  dataCalcKey={`dashboard-channel-gp-${ch.label.toLowerCase()}`}
                />
                <ChannelMetric
                  label="Margin"
                  value={pct(ch.gm)}
                  help={{
                    meaning: "Gross margin percentage — what portion of each sale dollar remains after direct COGS.",
                    formula: `gm = gp / avgPrice\nRetail: ${money3(result.retail.gp)} / ${money3(result.retail.price)} = ${pct(result.retail.gm)}\nWholesale: ${money3(result.wholesale.gp)} / ${money3(result.wholesale.price)} = ${pct(result.wholesale.gm)}\nDistributor: ${money3(result.distributor.gp)} / ${money3(result.distributor.price)} = ${pct(result.distributor.gm)}`,
                    context: `Healthy margins are typically 30-60% for retail, 15-40% for wholesale, 5-25% for distributor. Higher is better. Negative = selling below cost.`,
                  }}
                  dataCalcKey={`dashboard-channel-gm-${ch.label.toLowerCase()}`}
                />
                <ChannelMetric
                  label="OH / pack"
                  value={<span className="text-amber-600">{money3(-ch.ohPerPack)}</span>}
                  help={{
                    meaning: "Overhead allocated to each pack sold through this channel. Spread across all packs in channels where overhead is enabled.",
                    formula: `ohPerPack = ohTotal / includedMonthlyVolume\nohPerPackR = ${state.ohR ? money3(result.ohPerPack) : "$0"} (ohR=${state.ohR})\nohPerPackW = ${state.ohW ? money3(result.ohPerPack) : "$0"} (ohW=${state.ohW})\nohPerPackD = ${state.ohD ? money3(result.ohPerPack) : "$0"} (ohD=${state.ohD})`,
                    context: `Higher volume lowers per-pack overhead (economies of scale). If no channels carry overhead, this is $0. Always non-negative.`,
                  }}
                  dataCalcKey={`dashboard-channel-oh-${ch.label.toLowerCase()}`}
                />
                <ChannelMetric
                  label="Ship / pack"
                  value={<span className="text-cyan-600">{money3(-ch.shipPerPack)}</span>}
                  help={{
                    meaning: "Shipping cost per pack for this channel. Directly reduces operating profit.",
                    formula: `shipPerPackR = ${state.includeShip ? (state.useShippingRateTable && state.shippingRateBrackets.length > 0 ? "rateTable(totalUnitWeightPerPack)" : money3(state.shippingPerPack)) : "$0 (shipping disabled)"}\nshipPerPackW = ${state.includeShip ? money3(state.shippingPerPackW) : "$0 (shipping disabled)"}\nshipPerPackD = ${state.includeShip ? money3(state.shippingPerPackD) : "$0 (shipping disabled)"}`,
                    context: `Retail typically $3-8, B2B (wholesale/distributor) typically $1-4 due to pallet/freight. Lower is better. Zero if shipping disabled.`,
                  }}
                  dataCalcKey={`dashboard-channel-ship-${ch.label.toLowerCase()}`}
                />
                {ch.marketing > 0 && (
                  <ChannelMetric
                    label="Marketing/mo"
                    value={<span className="text-pink-600">-{money(ch.marketing)}</span>}
                    help={{
                      meaning: "Total monthly marketing expenses tagged to this channel from the Marketing tab.",
                      formula: `marketing = SUM(marketingExpenses.where(channel.${ch.label.toLowerCase()}=true).amount)\n${ch.label}: ${money(ch.marketing)}/mo`,
                      context: `Only shown when > 0. Marketing spend increases customer acquisition but must be recovered through margin. Track ROI via revenue per marketing dollar.`,
                    }}
                    dataCalcKey={`dashboard-channel-marketing-${ch.label.toLowerCase()}`}
                  />
                )}
                {ch.monthlyPacks > 0 && (
                  <ChannelMetric
                    label="Monthly Vol"
                    value={<span className="text-muted-foreground">{Math.round(ch.monthlyPacks).toLocaleString()}</span>}
                    help={{
                      meaning: "Forecast monthly pack sales for this channel, derived from SKU monthly volumes and channel mix percentages.",
                      formula: `monthlyPacks = SUM(sku.qty * sku.mix${ch.label[0]} / 100)\n${ch.label}: ${Math.round(ch.monthlyPacks).toLocaleString()} packs/mo`,
                      context: `Higher volume spreads fixed costs and improves per-unit economics. Must be > 0 for meaningful overhead allocation and break-even analysis.`,
                    }}
                    dataCalcKey={`dashboard-channel-vol-${ch.label.toLowerCase()}`}
                  />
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
                <FieldHelp
                  label="Shipping Employee Bonus"
                  meaning="Total monthly bonus paid to shipping employees based on per-item bonus rates multiplied by total monthly volume."
                  formula={`shipBonusTotal = SUM(shippingEmployees.where(perItemBonusEnabled).perItemBonus * totalMonthlyVolume)\n= ${money(shipBonusTotal)}/mo`}
                  context="Scales linearly with volume. Affects cash flow but not per-pack profit calculations directly. Paid across all channels."
                />
              </p>
            </div>
          )}

          {/* Commission note */}
          {hasCommissionPayout && (
            <div className="rounded-lg border border-orange-200 bg-orange-50 p-3">
              <p className="text-xs text-orange-700 font-medium flex items-center gap-1">
                <AlertTriangle className="h-3.5 w-3.5" />
                Commission Payout: {money(commResults.totalComm)}/mo ({pct(commResults.commPctGross)} of revenue)
                <FieldHelp
                  label="Commission Payout"
                  meaning="Total monthly sales commission including base salaries, variable commissions, overrides, and bonuses for all sales team members."
                  formula={`totalComm = president + SUM(VPs) + SUM(RSMs) + SUM(Salespeople)\n= ${money(commResults.totalComm)}/mo (${pct(commResults.commPctGross)} of revenue)\nBase salaries: ${money(commResults.totalBaseSalary)}/mo`}
                  context="Paid on B2B channels only. High commission % of revenue (>15%) may indicate need for restructuring. Includes hierarchy overrides (RSM → VP → President)."
                />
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
  const revenueR = result.channelProfits.find((channel) => channel.name === "Retail")?.revenue ?? 0;
  const revenueW = result.channelProfits.find((channel) => channel.name === "Wholesale")?.revenue ?? 0;
  const revenueD = result.channelProfits.find((channel) => channel.name === "Distributor")?.revenue ?? 0;
  const includedPacks = (state.includeR ? result.totalPacksR : 0) + (state.includeW ? result.totalPacksW : 0) + (state.includeD ? result.totalPacksD : 0);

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
          help={{
            meaning: "Weighted-average gross margin across all enabled channels, reflecting your true margin per revenue dollar when channels are mixed.",
            formula: `bgmp = bgpp / brev\n  = ${money3(result.bgpp)} / ${money3(result.brev)}\n  = ${pct(result.bgmp)}`,
            context: `Industry benchmark: 30-50% for consumer goods. <15% = low margin business needing volume. >50% = strong pricing power. Negative = losing money before overhead.`,
          }}
        />
        <KPICard
          title="Blended Revenue / Pack"
          value={money3(result.brev)}
          subtitle="Average revenue per pack across enabled channels"
          icon={DollarSign}
          color="bg-emerald-500"
          trend="neutral"
          dataCalcKey="dashboard-blended-revenue-per-pack"
          help={{
            meaning: "Average revenue per pack across all enabled channels. The effective price the business receives when channels are blended by their order volume mix.",
            formula: `brev = totalRevenue / includedPacks\n  = (${state.includeR ? money3(revenueR) : "$0"} + ${state.includeW ? money3(revenueW) : "$0"} + ${state.includeD ? money3(revenueD) : "$0"}) / ${includedPacks}\n  = ${money3(result.brev)}`,
            context: `This is the blended average selling price per pack, NOT the break-even point in dollars. Higher brev means higher effective pricing. Must be > cogsPerPack for viability.`,
          }}
        />
        <KPICard
          title="Monthly Volume"
          value={result.totalMonthlyVolume.toLocaleString()}
          subtitle="Total packs across all channels"
          icon={Package}
          color="bg-violet-500"
          trend={result.totalMonthlyVolume > 1000 ? "up" : "neutral"}
          dataCalcKey="dashboard-monthly-volume"
          help={{
            meaning: "Forecast total monthly pack sales across all SKUs and all channels, used for overhead allocation, cash flow, and break-even analysis.",
            formula: `totalMonthlyVolume = SUM(sku.qty for all skus)\n  = ${result.totalMonthlyVolume.toLocaleString()} packs/mo`,
            context: `Higher volume improves per-unit economics by spreading fixed overhead. >1000/mo = viable small business. >10,000/mo = scaling. Must be > 0 for meaningful per-pack overhead allocation.`,
          }}
        />
        <KPICard
          title="COGS / Pack"
          value={money3(result.cogsPerPack)}
          subtitle="Cost to produce one pack"
          icon={Package}
          color="bg-orange-500"
          trend={result.cogsPerPack < result.retail.price * 0.5 ? "up" : "down"}
          dataCalcKey="dashboard-cogs-per-pack"
          help={{
            meaning: "Cost of Goods Sold per pack — the direct cost to produce one unit including ingredients and packaging, weighted across all SKUs by order quantity.",
            formula: `cogsPerPack = avgIngCostPerPack + totalPackagingCostPerPack\n  = ${money3(result.avgIngCostPerPack)} + ${money3(result.totalPackagingCostPerPack)}\n  = ${money3(result.cogsPerPack)}`,
            context: `Must be < selling price for any channel. Target: <50% of retail price. If COGS > wholesale price, B2B channels are unviable. Driven by ingredient costs, packaging choices, and units per pack.`,
          }}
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
          help={{
            meaning: "Gross profit per pack sold through the retail channel — revenue minus direct COGS.",
            formula: `retail.gp = avgPriceR - cogsPerPack\n  = ${money3(result.retail.price)} - ${money3(result.cogsPerPack)}\n  = ${money3(result.retail.gp)}`,
            context: `Direct-to-consumer channel typically has highest GP per pack. Healthy range: $10-50. Negative = retail price below production cost. Affects blended margin, break-even, and cash flow.`,
          }}
        />
        <KPICard
          title="Wholesale GP"
          value={money3(result.wholesale.gp)}
          subtitle="Gross profit per pack"
          icon={DollarSign}
          color="bg-indigo-500"
          trend={result.wholesale.gp > 0 ? "up" : "down"}
          dataCalcKey="dashboard-wholesale-gp"
          help={{
            meaning: "Gross profit per pack sold through the wholesale channel — wholesale price minus direct COGS.",
            formula: `wholesale.gp = avgPriceW - cogsPerPack\n  = ${money3(result.wholesale.price)} - ${money3(result.cogsPerPack)}\n  = ${money3(result.wholesale.gp)}`,
            context: `Wholesale price = retailPrice * (1 - wDisc/100). Lower per-pack margin than retail but higher volume potential. Must be > 0 for channel viability. Affects blended margin and commissions.`,
          }}
        />
        <KPICard
          title="Distributor GP"
          value={money3(result.distributor.gp)}
          subtitle="Gross profit per pack"
          icon={DollarSign}
          color="bg-pink-500"
          trend={result.distributor.gp > 0 ? "up" : "down"}
          dataCalcKey="dashboard-distributor-gp"
          help={{
            meaning: "Gross profit per pack sold through the distributor channel — distributor price minus direct COGS.",
            formula: `distributor.gp = avgPriceD - cogsPerPack\n  = ${money3(result.distributor.price)} - ${money3(result.cogsPerPack)}\n  = ${money3(result.distributor.gp)}`,
            context: `Distributor price = wholesalePrice * (1 - dDisc/100). Deepest discount tier. Often thinnest margin but largest volume. Must be > 0. If negative, distributor channel is unviable regardless of volume.`,
          }}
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
          help={{
            meaning: "Cost to ship one pack to a retail (direct-to-consumer) customer. Includes postage, packaging materials, and handling.",
            formula: `shipPerPack = includeShip ? (useRateTable ? rateTable(totalUnitWeightPerPack) : shippingPerPack) : 0\n  = ${state.includeShip ? (state.useShippingRateTable && state.shippingRateBrackets.length > 0 ? "rateTable(" + money3(result.totalUnitWeightPerPack) + "g)" : money3(state.shippingPerPack)) : "$0 (disabled)"}\n  = ${money3(result.shipPerPack)}`,
            context: `Benchmark: $3-8 for D2C physical products. Higher for heavy/large items. Directly reduces operating profit. Can use rate table based on total pack weight (ingredients + packaging).`,
          }}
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
              help={{
                meaning: "Cost to ship one pack to a wholesale customer. Typically palletized freight with lower per-unit cost than D2C.",
                formula: `shippingPerPackW = includeShip ? state.shippingPerPackW : 0\n  = ${state.includeShip ? money3(state.shippingPerPackW) : "$0 (disabled)"}\n  = ${money3(result.shippingPerPackW)}`,
                context: `B2B shipping is typically $1-4 per pack via freight/pallet. Lower than retail shipping due to bulk. Directly reduces wholesale operating profit. Set in Shipping tab.`,
              }}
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
              help={{
                meaning: "Cost to ship one pack to a distributor. Typically the lowest per-unit shipping due to full-truckload or container freight.",
                formula: `shippingPerPackD = includeShip ? state.shippingPerPackD : 0\n  = ${state.includeShip ? money3(state.shippingPerPackD) : "$0 (disabled)"}\n  = ${money3(result.shippingPerPackD)}`,
                context: `Distributor shipping is typically $0.50-3 per pack via bulk freight. Lowest per-unit cost of all channels. Directly reduces distributor operating profit. Set in Shipping tab.`,
              }}
            />
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  Top Cost Driver
                  <FieldHelp
                    label="Top Cost Driver"
                    meaning="The single largest cost component in your cost breakdown pie chart — the category consuming the most dollars per pack."
                    formula={`topCost = MAX(costBreakdown by value)\nCurrent: ${topCost?.name || "N/A"} = ${topCost ? money3(topCost.value) : "$0"} per pack`}
                    context="Identifies the highest-leverage cost reduction target. If ingredients dominate, negotiate MOQ tiers. If packaging dominates, simplify layers. If shipping dominates, explore bulk freight or rate table optimization."
                  />
                </p>
                <FormulaTooltip
                  label="Top Cost Driver"
                  meaning="The single largest cost component in your cost breakdown."
                  formula={`topCost = MAX(costBreakdown by value)\nCurrent: ${topCost?.name || "N/A"} = ${topCost ? money3(topCost.value) : "$0"}`}
                  context="This is your biggest cost reduction opportunity. Focus here first for margin improvement."
                >
                  <p className="text-lg font-bold cursor-help">{topCost?.name || "N/A"}</p>
                </FormulaTooltip>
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
                  <p className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                    Retail Tax Impact
                    <FieldHelp
                      label="Retail Tax Impact"
                      meaning="Sales tax applied to retail channel sales, showing both the tax rate and the total price customers pay including tax."
                      formula={`retailPriceWithTax = avgPriceR * (1 + retailSalesTaxRate/100)\n  = ${money3(result.retail.price)} * (1 + ${state.retailSalesTaxRate}/100)\n  = ${money3(result.retailPriceWithTax)}\nretailTaxAmount = avgPriceR * retailSalesTaxRate/100 = ${money3(result.retailTaxAmount)}`}
                      context="Tax is typically collected from customers and remitted to authorities — it does not affect your gross profit (you collect and pass through). However, it affects customer willingness to pay and competitive positioning."
                    />
                  </p>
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
                  <p className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                    Campaign Effect
                    <FieldHelp
                      label="Campaign Effect"
                      meaning="Net annual financial impact of all active promotional campaigns, combining discounted revenue, volume uplift, and margin compression."
                      formula={`netAnnualEffect = SUM(campaignRev - normalRev for all campaigns)\n  = ${money3(campaignEffect)}\nRevenue at risk: ${money3(result.campaignImpact?.totalRevenueAtRisk ?? 0)}\nMargin compression: ${money3(result.campaignImpact?.totalMarginCompression ?? 0)}`}
                      context={`${campaignEffect >= 0 ? "Positive" : "Negative"} annual impact. Positive = volume uplift outweighs discount. Negative = discounts are too deep or campaigns too long. Evaluate per-campaign ROI in the Campaigns tab.`}
                    />
                  </p>
                  <FormulaTooltip
                    label="Campaign Effect"
                    meaning="Net annual financial impact of all promotional campaigns."
                    formula={`netAnnualEffect = SUM(campaignRev - normalRev)\n= ${money3(campaignEffect)}`}
                    context={`${campaignEffect >= 0 ? "Campaigns are net positive — volume uplift outweighs discount." : "Campaigns are net negative — discounts too deep for volume gained."}`}
                  >
                    <p className={`text-lg font-bold cursor-help ${campaignEffect >= 0 ? "text-green-600" : "text-red-600"}`} data-calc-key="dashboard-campaign-effect">
                      {money3(campaignEffect)}
                    </p>
                  </FormulaTooltip>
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
                  <p className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                    Override Cost
                    <FieldHelp
                      label="Override Cost"
                      meaning="Total cost of all enabled override entries — percentage-based fees applied to channel revenue or net profit (e.g., platform fees, broker commissions, regulatory costs)."
                      formula={`totalOverrideCost = SUM(override.amount for enabled overrides)\n  = ${money3(result.overrides?.totalOverrideCost ?? 0)}\nActive overrides: ${state.overrides.filter((o) => o.enabled).length}`}
                      context="Overrides are post-sale deductions like Amazon fees (8-15%), broker commissions (5-10%), or regulatory fees. Applied to selected channels. Reduces operating profit. Review in Overrides tab."
                    />
                  </p>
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
                  <p className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                    Affiliate Commission
                    <FieldHelp
                      label="Affiliate Commission"
                      meaning="Total monthly commission paid to affiliate partners for driving retail sales, based on the active tier's commission structure."
                      formula={`afInitialCommission = afCommissionPerPack * afPacks\n  = ${money3(result.affiliate.initialCommission)}\nCommission % of revenue: ${result.affiliate.commissionAsPercentOfRevenue.toFixed(1)}%\nNet affiliate profit: ${money3(result.affiliate.netProfit)}`}
                      context="Affiliate commission is a customer acquisition cost. Healthy range: 5-20% of affiliate revenue. If net affiliate profit is negative, the program is losing money. Adjust tier rates or basis in the Affiliates tab."
                    />
                  </p>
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
