import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

import type { CalculatorState, CalculationResult, CashFlowMonth, CashFlowWeek } from "@/types/calculator";
import { money3, money } from "@/lib/calculator";
import { InfoTooltip, FieldHelp } from "@/components/InfoTooltip";
import { FormulaTooltip } from "@/components/FormulaTooltip";
import { CashFlowChart } from "@/components/CashFlowChart";
import { DesktopTable, MobileOnly } from "@/components/ResponsiveTable";
import { Input } from "@/components/ui/input";
import { Landmark, HardHat, Plus, Trash2, Wallet, Clock, Truck, UserCog, AlertCircle } from "lucide-react";

interface CashFlowTabProps {
  state: CalculatorState;
  result: CalculationResult;
  isWeekly: boolean;
  onToggleWeekly: () => void;
  updateState: (patch: Partial<CalculatorState>) => void;
}

interface CashFlowTableRow {
  label: string;
  startingBalance: number;
  cashIn: number;
  cashOut: number;
  netCashFlow: number;
  endingBalance: number;
  revenueCollected?: number;
  cogsPaid?: number;
  overheadPaid?: number;
  commissionsPaid?: number;
  marketingSalaryTotal?: number;
  marketingExpenseTotal?: number;
  shippingSalaryTotal?: number;
  shippingBonusTotal?: number;
  shippingMaterialsTotal?: number;
  debtServicePaid?: number;
  capexPaid?: number;
}

type CashFlowRow = CashFlowMonth | CashFlowWeek;

function isCashFlowWeek(row: CashFlowRow): row is CashFlowWeek {
  return 'week' in row && typeof row.week === 'number';
}

export function CashFlowTab({ state, result, isWeekly, onToggleWeekly, updateState }: CashFlowTabProps) {
  const cf = result.cashFlow;
  if (!cf || cf.months.length === 0) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-muted-foreground">
          Cash Flow data not available. Ensure starting cash and payment terms are set.
        </CardContent>
      </Card>
    );
  }

  const data = isWeekly && cf.weekly ? cf.weekly : cf.months;

  const rows: CashFlowTableRow[] = data.map((row) => {
    if (isCashFlowWeek(row)) {
      return {
        label: `W${row.week}`,
        startingBalance: row.startingBalance,
        cashIn: row.cashIn,
        cashOut: row.cashOut,
        netCashFlow: row.netCashFlow,
        endingBalance: row.endingBalance,
      };
    }
    return {
      label: row.monthLabel,
      startingBalance: row.startingBalance,
      cashIn: row.cashIn,
      cashOut: row.cashOut,
      netCashFlow: row.netCashFlow,
      endingBalance: row.endingBalance,
      revenueCollected: row.revenueCollected,
      cogsPaid: row.cogsPaid,
      overheadPaid: row.overheadPaid,
      commissionsPaid: row.commissionsPaid,
      marketingSalaryTotal: row.marketingSalaryTotal,
      marketingExpenseTotal: row.marketingExpenseTotal,
      shippingSalaryTotal: row.shippingSalaryTotal,
      shippingBonusTotal: row.shippingBonusTotal,
      shippingMaterialsTotal: row.shippingMaterialsTotal,
      debtServicePaid: row.debtServicePaid,
      capexPaid: row.capexPaid,
    };
  });

  const noChannels = !state.includeR && !state.includeW && !state.includeD;

  return (
    <div className="space-y-6">
      {/* Empty state: no channels */}
      {noChannels && (
        <Card className="border-amber-300 bg-gradient-to-r from-amber-50 to-amber-100/50">
          <CardContent className="p-5">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="font-semibold text-amber-800 text-sm">No Revenue — No Cash In</h3>
                <p className="text-xs text-amber-700 leading-relaxed">
                  All sales channels are off. Cash flow projections require at least one enabled channel.
                  Go to the Channels tab and check Retail, Wholesale, or Distributor to begin.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Alert Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <FormulaTooltip
          label="Starting Cash"
          formula={`state.startingCashBalance\n= ${money3(cf.startingCash)}`}
          meaning="Your bank balance at the beginning of the forecast."
          context="All cash flows build on this foundation. If starting cash is too low, you may run negative before revenue collections catch up."
        >
          <Card className="cursor-help bg-primary/5">
            <CardContent className="p-3">
              <div className="text-xs text-muted-foreground">Starting Cash</div>
              <div className="text-xl font-bold tabular-nums">{money3(cf.startingCash)}</div>
            </CardContent>
          </Card>
        </FormulaTooltip>

        <FormulaTooltip
          label="Lowest Balance"
          formula={`min(endingBalance) across all months\n= ${money3(cf.lowestBalance)} in month ${cf.lowestBalanceMonth}`}
          meaning="The deepest cash trough during the 12-month forecast."
          context="If negative, this is how much additional funding you need to avoid insolvency. The month tells you when the crunch hits."
        >
          <Card className={`cursor-help ${cf.lowestBalance < 0 ? "bg-red-50 dark:bg-red-900/20" : "bg-green-50 dark:bg-green-900/20"}`}>
            <CardContent className="p-3">
              <div className="text-xs text-muted-foreground">Lowest Balance</div>
              <div className="text-xl font-bold tabular-nums">{money3(cf.lowestBalance)}</div>
              <div className="text-xs text-muted-foreground">Month {cf.lowestBalanceMonth}</div>
            </CardContent>
          </Card>
        </FormulaTooltip>

        <FormulaTooltip
          label="Cash Breakeven"
          formula={`First month of the final uninterrupted positive run through month 12\n= ${cf.cashBreakevenMonth ? `Mo ${cf.cashBreakevenMonth}` : "N/A"}`}
          meaning="The first month where your ending balance stays positive through month 12 without dipping negative again."
          context="This is a sustained-positive breakeven, not just any month with a positive balance. Null if month 12 is not positive."
        >
          <Card className="cursor-help bg-blue-50 dark:bg-blue-900/20">
            <CardContent className="p-3">
              <div className="text-xs text-muted-foreground">Cash Breakeven</div>
              <div className="text-xl font-bold tabular-nums">{cf.cashBreakevenMonth ? `Mo ${cf.cashBreakevenMonth}` : "N/A"}</div>
            </CardContent>
          </Card>
        </FormulaTooltip>

        <FormulaTooltip
          label="12-Month Net Flow"
          formula={`totalCashIn - totalCashOut\n= ${money3(cf.totalNetFlow)}`}
          meaning="Total cash collected minus total cash spent over the full 12 months."
          context="Positive means you accumulated cash over the year. Negative means you burned cash. This is the bottom-line cash movement."
        >
          <Card className={`cursor-help ${cf.totalNetFlow >= 0 ? "bg-green-50 dark:bg-green-900/20" : "bg-red-50 dark:bg-red-900/20"}`}>
            <CardContent className="p-3">
              <div className="text-xs text-muted-foreground">12-Mo Net Flow</div>
              <div className="text-xl font-bold tabular-nums">{money3(cf.totalNetFlow)}</div>
            </CardContent>
          </Card>
        </FormulaTooltip>
      </div>

      {/* Cash Flow Settings */}
      <div className="flex items-center gap-2 py-1">
        <div className="h-0.5 flex-1 bg-gradient-to-r from-teal-300 via-orange-300 to-transparent" />
        <span className="text-xs font-bold text-teal-600 uppercase tracking-wider bg-teal-100 px-2 py-0.5 rounded">Cash Flow Tools</span>
        <div className="h-0.5 flex-1 bg-gradient-to-l from-orange-300 via-teal-300 to-transparent" />
      </div>

      <Card className="border-dashed border-2 bg-gradient-to-br from-teal-100 via-teal-50 to-white dark:from-teal-900/30 dark:via-teal-950/20 dark:to-transparent shadow-md border-l-4 border-l-teal-400">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Wallet className="h-5 w-5 text-teal-500" />
            Cash Flow Settings
            <span className="bg-teal-100 text-teal-700 text-[10px] px-1.5 py-0.5 rounded font-medium uppercase tracking-wider">Tool</span>
            <InfoTooltip
              text="These settings control the timing of all cash movements. Starting cash is your opening bank balance. Lead time plus supplier payment days determine when COGS cash outflow happens (days from PO to delivery + days to pay supplier). Customer payment terms are days from sale to cash collection per channel. Together they determine whether you have enough cash to operate."
              label="Cash Flow Settings"
            />
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 pt-0">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="space-y-1">
              <Label htmlFor="starting-cash" className="text-xs font-medium flex items-center gap-1">
                <Wallet className="h-3 w-3 text-teal-500" />
                Starting Cash ($)
                <FieldHelp
                  label="Starting Cash"
                  meaning="Your bank balance at the start of the forecast period."
                  context="This is the foundation all cash flows build on. A higher starting balance delays the cash crunch and may improve your breakeven month."
                />
              </Label>
              <Input
                id="starting-cash"
                type="number"
                inputMode="decimal"
                value={state.startingCashBalance}
                onChange={(e) => updateState({ startingCashBalance: Number(e.target.value) })}
                className="h-8"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="lead-time" className="text-xs font-medium flex items-center gap-1">
                <Clock className="h-3 w-3 text-teal-500" />
                Lead Time (days)
                <FieldHelp
                  label="Lead Time"
                  meaning="Days from placing a purchase order with your supplier to receiving the goods."
                  formula="cogsDelayMonths = ceil((leadTimeDays + maxSupplierPaymentDays) / 30)"
                  context="Combined with the longest supplier payment term across all ingredients to determine when COGS cash outflow happens. Longer lead time = later COGS payment = more cash tied up in inventory."
                />
              </Label>
              <Input
                id="lead-time"
                type="number"
                inputMode="decimal"
                value={state.inventoryLeadTimeDays}
                onChange={(e) => updateState({ inventoryLeadTimeDays: Number(e.target.value) })}
                className="h-8"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="debt-service" className="text-xs font-medium flex items-center gap-1">
                <Landmark className="h-3 w-3 text-teal-500" />
                Debt Service ($/mo)
                <FieldHelp
                  label="Debt Service"
                  meaning="Fixed monthly loan or debt payments."
                  formula="debtPaid = debtServiceMonthly (every month)"
                  context="Paid regardless of sales volume. Shown as a recurring cash outflow each month. Reduce debt service to improve cash flow."
                />
              </Label>
              <Input
                id="debt-service"
                type="number"
                inputMode="decimal"
                value={state.debtServiceMonthly}
                onChange={(e) => updateState({ debtServiceMonthly: Math.max(0, Number(e.target.value)) })}
                className="h-8"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-medium flex items-center gap-1">
              <Truck className="h-3.5 w-3.5 text-teal-500" />
              Customer Payment Terms (days after sale)
              <FieldHelp
                label="Payment Terms"
                meaning="How many days after a sale before you collect cash from each channel."
                formula="delayMonths = ceil(paymentTermsDays / 30)\nrevenueCollected in month m = revenue from month (m - delayMonths)"
                context="Retail is typically immediate (0–7 days), wholesale often NET 30, and distributor NET 60 or 90. These delays directly affect your cash flow timing and can create a cash crunch even when the business is profitable on paper."
              />
            </Label>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="pay-terms-retail" className="text-xs text-muted-foreground flex items-center gap-1">
                  Retail
                  <FieldHelp
                    label="Retail Payment Terms"
                    meaning="Days from retail sale to cash collection."
                    formula="retailDelay = ceil(retailDays / 30)"
                    context="Retail sales typically collect fastest (often immediate or within a few days). Shorter terms improve cash flow."
                  />
                </Label>
                <Input
                  id="pay-terms-retail"
                  type="number"
                  inputMode="decimal"
                  value={state.customerPaymentTerms.retailDays}
                  onChange={(e) => updateState({ customerPaymentTerms: { ...state.customerPaymentTerms, retailDays: Number(e.target.value) } })}
                  className="h-8"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="pay-terms-wholesale" className="text-xs text-muted-foreground flex items-center gap-1">
                  Wholesale
                  <FieldHelp
                    label="Wholesale Payment Terms"
                    meaning="Days from wholesale sale to cash collection."
                    formula="wholesaleDelay = ceil(wholesaleDays / 30)"
                    context="Wholesale buyers often negotiate NET 30–60 terms. Longer terms mean more working capital required."
                  />
                </Label>
                <Input
                  id="pay-terms-wholesale"
                  type="number"
                  inputMode="decimal"
                  value={state.customerPaymentTerms.wholesaleDays}
                  onChange={(e) => updateState({ customerPaymentTerms: { ...state.customerPaymentTerms, wholesaleDays: Number(e.target.value) } })}
                  className="h-8"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="pay-terms-distributor" className="text-xs text-muted-foreground flex items-center gap-1">
                  Distributor
                  <FieldHelp
                    label="Distributor Payment Terms"
                    meaning="Days from distributor sale to cash collection."
                    formula="distributorDelay = ceil(distributorDays / 30)"
                    context="Distributors often have the longest payment terms (NET 60–90). This creates the biggest cash flow lag and working capital need."
                  />
                </Label>
                <Input
                  id="pay-terms-distributor"
                  type="number"
                  inputMode="decimal"
                  value={state.customerPaymentTerms.distributorDays}
                  onChange={(e) => updateState({ customerPaymentTerms: { ...state.customerPaymentTerms, distributorDays: Number(e.target.value) } })}
                  className="h-8"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Override Cost Summary */}
      {(result.overrides?.totalOverrideCost ?? 0) > 0 && (
        <Card className="border-dashed border-2 bg-gradient-to-br from-emerald-100 via-emerald-50 to-white dark:from-emerald-900/30 dark:via-emerald-950/20 dark:to-transparent shadow-md border-l-4 border-l-emerald-400">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <UserCog className="h-5 w-5 text-emerald-500" />
              Override Payouts
              <span className="bg-emerald-100 text-emerald-700 text-[10px] px-1.5 py-0.5 rounded font-medium uppercase tracking-wider">Tool</span>
              <InfoTooltip
                text="Monthly override payments to named individuals. These are fixed percentage payouts based on selected channel revenue, separate from commissions and affiliate fees. Shown as a recurring cash outflow each month."
                label="Override Payouts"
              />
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-2">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {result.overrides?.entries.map((entry, i) => (
                <div key={i} className="bg-white/70 dark:bg-black/20 rounded-md p-2">
                  <p className="text-xs text-muted-foreground">{entry.name}</p>
                  <p className="text-sm font-bold text-amber-700">{money3(entry.amount)}</p>
                  <p className="text-[10px] text-muted-foreground">{entry.percentage}% of {entry.channels.join(", ")}</p>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between pt-1 border-t">
              <span className="text-xs text-muted-foreground">Total monthly override payout</span>
              <span className="text-sm font-bold text-amber-700">{money3(result.overrides?.totalOverrideCost ?? 0)}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Capital Expenditures */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border-dashed border-2 bg-gradient-to-br from-orange-100 via-orange-50 to-white dark:from-orange-900/30 dark:via-orange-950/20 dark:to-transparent shadow-md border-l-4 border-l-orange-400">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <HardHat className="h-5 w-5 text-orange-500" />
              Capital Expenditures
              <span className="bg-orange-100 text-orange-700 text-[10px] px-1.5 py-0.5 rounded font-medium uppercase tracking-wider">Tool</span>
              <InfoTooltip
                text="One-time investments (equipment, vehicles, facility improvements) by month. These appear as cash outflows in the respective month. Use this to model major purchases that affect your cash position."
                label="Capital Expenditures"
              />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 pt-0">
            {state.capitalExpenditures.length === 0 && (
              <div className="text-xs text-amber-600 bg-amber-50 rounded-md p-2.5 flex items-start gap-2">
                <Landmark className="h-4 w-4 shrink-0 mt-0.5" />
                <span>No CapEx items yet. Add equipment, vehicles, or facility investments to model their cash impact.</span>
              </div>
            )}
            {state.capitalExpenditures.map((capex, idx) => (
              <div key={idx} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-end">
                <div className="space-y-0.5">
                  <Label htmlFor={`capex-name-${idx}`} className="text-[10px] text-muted-foreground">
                    Name
                    <InfoTooltip text="Descriptive name for this capital expenditure (e.g., 'CNC Machine', 'Delivery Van', 'Warehouse Buildout'). For reference only." label="CapEx Name" />
                  </Label>
                  <Input
                    id={`capex-name-${idx}`}
                    className="h-7 text-xs"
                    value={capex.name}
                    onChange={(e) => {
                      const updated = [...state.capitalExpenditures];
                      updated[idx] = { ...capex, name: e.target.value };
                      updateState({ capitalExpenditures: updated });
                    }}
                    aria-label={`Capital expenditure ${idx + 1} name`}
                  />
                </div>
                <div className="space-y-0.5">
                  <Label htmlFor={`capex-amount-${idx}`} className="text-[10px] text-muted-foreground">
                    Amount ($)
                    <FieldHelp
                      label="CapEx Amount"
                      meaning="Total cash outflow for this capital expenditure."
                      formula="capexPaid in month m = Σ(capex.amount) where capex.month == m"
                      context="Appears as a one-time cash outflow in the specified month. Unlike operating costs, CapEx does not repeat monthly."
                    />
                  </Label>
                  <Input
                    id={`capex-amount-${idx}`}
                    type="number"
                    inputMode="decimal"
                    className="h-7 text-xs"
                    value={capex.amount}
                    onChange={(e) => {
                      const updated = [...state.capitalExpenditures];
                      updated[idx] = { ...capex, amount: Math.max(0, Number(e.target.value)) };
                      updateState({ capitalExpenditures: updated });
                    }}
                    aria-label={`Capital expenditure ${idx + 1} amount`}
                  />
                </div>
                <div className="space-y-0.5">
                  <Label htmlFor={`capex-month-${idx}`} className="text-[10px] text-muted-foreground">
                    Month
                    <InfoTooltip text="Which month (1–12) this capital expenditure is paid. The cash outflow appears in that month's cash flow table." label="CapEx Month" />
                  </Label>
                  <div className="flex items-center gap-1">
                    <Input
                      id={`capex-month-${idx}`}
                      type="number"
                      min={1}
                      max={12}
                      inputMode="decimal"
                      className="h-7 text-xs w-14"
                      value={capex.month}
                      onChange={(e) => {
                        const updated = [...state.capitalExpenditures];
                        updated[idx] = { ...capex, month: Math.max(1, Math.min(12, Number(e.target.value))) };
                        updateState({ capitalExpenditures: updated });
                      }}
                      aria-label={`Capital expenditure ${idx + 1} month`}
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive h-7 w-7 p-0"
                      onClick={() => {
                        const updated = state.capitalExpenditures.filter((_, i) => i !== idx);
                        updateState({ capitalExpenditures: updated });
                      }}
                      aria-label={`Remove capital expenditure ${idx + 1}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs w-full"
              onClick={() => {
                updateState({
                  capitalExpenditures: [...state.capitalExpenditures, { id: `capex-${Date.now()}`, name: "", amount: 0, month: 1 }],
                });
              }}
            >
              <Plus className="h-3 w-3 mr-1" /> Add CapEx Item
            </Button>
          </CardContent>
        </Card>

        {/* Debt Service */}
        <Card className="border-dashed border-2 bg-gradient-to-br from-orange-100 via-orange-50 to-white dark:from-orange-900/30 dark:via-orange-950/20 dark:to-transparent shadow-md border-l-4 border-l-orange-400">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Landmark className="h-5 w-5 text-orange-500" />
              Debt Service
              <span className="bg-orange-100 text-orange-700 text-[10px] px-1.5 py-0.5 rounded font-medium uppercase tracking-wider">Tool</span>
              <InfoTooltip
                text="Fixed monthly loan or debt payments that reduce your cash balance. Enter the total monthly payment across all loans. This is treated as a recurring cash outflow every month."
                label="Debt Service"
              />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            <div className="space-y-1.5">
              <Label htmlFor="debt-service-monthly" className="text-xs font-medium flex items-center gap-1">
                Monthly Debt Payment ($)
                <FieldHelp
                  label="Monthly Debt Payment"
                  meaning="Total monthly loan or debt payment across all loans."
                  formula="debtPaid = debtServiceMonthly (every month, months 1–12)"
                  context="A recurring fixed cash outflow regardless of sales volume. Paid every month in the cash flow projection. Reducing debt service improves monthly net cash flow."
                />
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="debt-service-monthly"
                  type="number"
                  step="0.01"
                  inputMode="decimal"
                  className="w-36 h-7"
                  value={state.debtServiceMonthly}
                  onChange={(e) => updateState({ debtServiceMonthly: Math.max(0, Number(e.target.value)) })}
                />
                {state.debtServiceMonthly > 0 && (
                  <span className="text-xs text-green-600">
                    {money3(state.debtServiceMonthly)}/mo in cash flow
                  </span>
                )}
              </div>
            </div>
            {state.debtServiceMonthly === 0 && (
              <div className="text-xs text-amber-600 bg-amber-50 rounded-md p-2.5 flex items-start gap-2">
                <Landmark className="h-4 w-4 shrink-0 mt-0.5" />
                <span>No debt service set. If you have monthly loan payments, enter the amount to see their impact on cash flow.</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Cash Flow Chart */}
      <CashFlowChart cashFlow={cf} />

      {/* Toggle */}
      <div className="flex items-center justify-end gap-2">
        <Label className="text-sm text-muted-foreground">View:</Label>
        <Button size="sm" variant={!isWeekly ? "default" : "outline"} onClick={() => isWeekly && onToggleWeekly()}>
          Monthly
        </Button>
        <Button size="sm" variant={isWeekly ? "default" : "outline"} onClick={() => !isWeekly && onToggleWeekly()}>
          Weekly
        </Button>
      </div>

      {/* Cash Flow Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {isWeekly ? "Weekly Cash Flow" : "Monthly Cash Flow"}
            <InfoTooltip text="Tracks cash in (revenue collected, subscriptions) and cash out (COGS, overhead, debt, CapEx) over time. Ending balance rolls forward as the next period's starting balance. COGS outflow is delayed by lead time + max supplier payment days. Revenue collection is delayed by channel-specific payment terms." label="Cash Flow" />
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-lg border">
            <DesktopTable>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>
                      {isWeekly ? "Week" : "Month"}
                      <InfoTooltip text={isWeekly ? "Week number (1–52) of the forecast. Weekly values are interpolated by dividing monthly cash flows by 52/12 ≈ 4.33 weeks per month." : "Calendar month (Jan–Dec) of the projection."} label={isWeekly ? "Week" : "Month"} />
                    </TableHead>
                    <TableHead className="text-right">
                      Starting
                      <FieldHelp
                        label="Starting Balance"
                        meaning="Bank balance at the start of this period."
                        formula="previousPeriod.endingBalance"
                        context="Carried forward from the previous period's ending balance. This is the cash you have available before any period activity."
                      />
                    </TableHead>
                    <TableHead className="text-right text-green-600">
                      Cash In
                      <FieldHelp
                        label="Cash In"
                        meaning="All cash received this period."
                        formula="revenueCollected + subscriptionRevenue\nrevenueCollected = Σ(channelRevenue from month m - delayMonths)"
                        context="Revenue is collected after channel-specific payment term delays. Subscription revenue is collected in the same month (no delay)."
                      />
                    </TableHead>
                    <TableHead className="text-right text-red-500">
                      Cash Out
                      <FieldHelp
                        label="Cash Out"
                        meaning="All cash paid this period."
                        formula="cogsPaid + overhead + commissions + overrides + debt + CapEx + marketing + shipping"
                        context="COGS is delayed by lead time + max supplier payment days. All other outflows (overhead, commissions, debt, marketing, shipping) are paid in the current month."
                      />
                    </TableHead>
                    <TableHead className="text-right">
                      Net
                      <FieldHelp
                        label="Net Cash Flow"
                        meaning="Cash in minus cash out for the period."
                        formula="cashIn - cashOut"
                        context="Positive means more money came in than went out. Negative means you burned cash this period."
                      />
                    </TableHead>
                    <TableHead className="text-right">
                      Ending
                      <FieldHelp
                        label="Ending Balance"
                        meaning="Bank balance at end of this period."
                        formula="startingBalance + netCashFlow"
                        context="Rolls forward as next period's starting balance. If negative, you're in a cash deficit and need additional funding."
                      />
                    </TableHead>
                    {!isWeekly && (
                      <>
                        <TableHead className="text-right text-xs">
                          Revenue
                          <FieldHelp
                            label="Revenue Collected"
                            meaning="Channel revenue actually collected in this month."
                            formula="Σ(channelRevenue from month m - channelDelayMonths)"
                            context="Only revenue from sales that have passed their payment term delay is collected. Early months may show $0 if payment terms are longer than the month number."
                          />
                        </TableHead>
                        <TableHead className="text-right text-xs">
                          COGS
                          <FieldHelp
                            label="COGS Paid"
                            meaning="Cost of goods sold paid in cash this month."
                            formula="m > cogsDelayMonths ? monthlyCogsPerPack × totalMonthlyVolume + subscriptionCOGS : 0\ncogsDelayMonths = ceil((leadTime + maxSupplierPaymentDays) / 30)"
                            context="Delayed by inventory lead time plus the longest supplier payment term across all ingredients. Early months show $0 until the delay period passes."
                          />
                        </TableHead>
                        <TableHead className="text-right text-xs">
                          Overhead
                          <FieldHelp
                            label="Overhead Paid"
                            meaning="Total overhead and third-party costs paid this month."
                            formula="manualOverheadTotal + (includeThirdParty ? thirdPartyTotal : 0)"
                            context="Fixed monthly overhead paid every month regardless of sales volume. Includes manual overhead items and any enabled third-party company costs."
                          />
                        </TableHead>
                        <TableHead className="text-right text-xs">
                          Commissions
                          <FieldHelp
                            label="Commissions Paid"
                            meaning="Total sales commissions and bonuses paid this month."
                            formula="Σ(baseSalary + commission + bonus) for all salespersons, RSMs, VPs, and President"
                            context="Includes fixed base salaries plus performance-based commissions and achievement bonuses. Paid every month."
                          />
                        </TableHead>
                        <TableHead className="text-right text-xs">
                          Marketing
                          <FieldHelp
                            label="Marketing Costs"
                            meaning="Total marketing employee salaries and expenses this month."
                            formula="marketingEnabled ? Σ(salaries) + Σ(expenses) : 0\nsalary = isHourly ? hourlyRate × hoursPerWeek × 52/12 : monthlySalary"
                            context="Hourly marketing employees use 52/12 conversion (weekly hours to monthly equivalent). Only paid if marketing is enabled."
                          />
                        </TableHead>
                        <TableHead className="text-right text-xs">
                          Ship Labor
                          <FieldHelp
                            label="Shipping Labor"
                            meaning="Total shipping employee salaries and production bonuses this month."
                            formula="shippingEmployeesEnabled ? Σ(salaries) + Σ(bonuses) : 0\nsalary = isHourly ? hourlyRate × hoursPerWeek × 52/12 : monthlySalary\nbonus = perItemBonusEnabled ? perItemBonus × totalMonthlyVolume : 0"
                            context="Hourly shipping employees use 52/12 conversion. Bonuses are volume-based and scale with monthly pack volume. Only paid if shipping employees are enabled."
                          />
                        </TableHead>
                        <TableHead className="text-right text-xs">
                          Ship Materials
                          <FieldHelp
                            label="Shipping Materials"
                            meaning="Total cost of shipping materials (boxes, tape, labels, etc.) this month."
                            formula="Σ(shippingMaterial.costPerPack) × totalMonthlyVolume"
                            context="Variable cost that scales with pack volume. Always applies — independent of the shipping employee toggle."
                          />
                        </TableHead>
                        <TableHead className="text-right text-xs">
                          Debt/CapEx
                          <FieldHelp
                            label="Debt & CapEx"
                            meaning="Debt service payments plus capital expenditures in this month."
                            formula="debtServiceMonthly + Σ(CapEx.amount where month == current)"
                            context="Debt is a fixed monthly outflow. CapEx is a one-time outflow in the specified month only."
                          />
                        </TableHead>
                      </>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row, i) => {
                    const isNeg = row.endingBalance < 0;
                    return (
                      <TableRow key={i} className={isNeg ? "bg-red-50/50 dark:bg-red-900/10" : ""}>
                        <TableCell className="font-medium">
                          {row.label}
                        </TableCell>
                        <TableCell className="text-right">{money(row.startingBalance)}</TableCell>
                        <TableCell className="text-right text-green-600">{money(row.cashIn)}</TableCell>
                        <TableCell className="text-right text-red-500">{money(row.cashOut)}</TableCell>
                        <TableCell className={`text-right font-medium ${row.netCashFlow >= 0 ? "text-green-600" : "text-red-500"}`}>
                          {money(row.netCashFlow)}
                        </TableCell>
                        <TableCell className={`text-right font-bold ${isNeg ? "text-red-600" : ""}`}>
                          {money(row.endingBalance)}
                        </TableCell>
                        {!isWeekly && (
                          <>
                            <TableCell className="text-right text-xs text-muted-foreground">{money(row.revenueCollected ?? 0)}</TableCell>
                            <TableCell className="text-right text-xs text-muted-foreground">{money(row.cogsPaid ?? 0)}</TableCell>
                            <TableCell className="text-right text-xs text-muted-foreground">{money(row.overheadPaid ?? 0)}</TableCell>
                            <TableCell className="text-right text-xs text-muted-foreground">{money(row.commissionsPaid ?? 0)}</TableCell>
                            <TableCell className="text-right text-xs text-muted-foreground">{money((row.marketingSalaryTotal ?? 0) + (row.marketingExpenseTotal ?? 0))}</TableCell>
                            <TableCell className="text-right text-xs text-muted-foreground">{money((row.shippingSalaryTotal ?? 0) + (row.shippingBonusTotal ?? 0))}</TableCell>
                            <TableCell className="text-right text-xs text-muted-foreground">{money(row.shippingMaterialsTotal ?? 0)}</TableCell>
                            <TableCell className="text-right text-xs text-muted-foreground">{money((row.debtServicePaid ?? 0) + (row.capexPaid ?? 0))}</TableCell>
                          </>
                        )}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </DesktopTable>

            <MobileOnly>
              <div className="space-y-2">
                {rows.map((row, i) => {
                  const isNeg = row.endingBalance < 0;
                  return (
                    <Card key={i} className={`border-l-4 ${isNeg ? "border-l-red-400" : "border-l-primary"}`}>
                      <CardContent className="p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-sm">{row.label}</span>
                          <span className={`text-xs font-medium ${isNeg ? "text-red-600" : "text-green-600"}`}>
                            End: {money(row.endingBalance)}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                          <div>
                            <span className="text-muted-foreground">Start:</span>{" "}
                            <FieldHelp label="Starting" meaning="Balance at period start." formula="previousPeriod.endingBalance" context="Carried forward." />
                            {money(row.startingBalance)}
                          </div>
                          <div>
                            <span className="text-green-600">In:</span>{" "}
                            <FieldHelp label="Cash In" meaning="Cash received this period." formula="revenueCollected + subscriptionRevenue" context="After payment term delays." />
                            {money(row.cashIn)}
                          </div>
                          <div>
                            <span className="text-red-500">Out:</span>{" "}
                            <FieldHelp label="Cash Out" meaning="Cash paid this period." formula="COGS + OH + commissions + overrides + debt + CapEx + marketing + shipping" context="COGS is delayed by lead time + supplier terms." />
                            {money(row.cashOut)}
                          </div>
                          <div>
                            <span className="font-medium">Net:</span>{" "}
                            <FieldHelp label="Net" meaning="Cash in minus cash out." formula="cashIn - cashOut" context="Positive = accumulating cash." />
                            {money(row.netCashFlow)}
                          </div>
                          {!isWeekly && (
                            <>
                              <div>
                                <span className="text-muted-foreground">Rev:</span>{" "}
                                <FieldHelp label="Revenue" meaning="Revenue collected this month." formula="Σ(channel revenue from m - delayMonths)" context="After payment term delays." />
                                {money(row.revenueCollected ?? 0)}
                              </div>
                              <div>
                                <span className="text-muted-foreground">COGS:</span>{" "}
                                <FieldHelp label="COGS" meaning="COGS paid this month." formula="m > cogsDelay ? monthlyCogs × volume + subCOGS : 0" context="Delayed by lead time + supplier terms." />
                                {money(row.cogsPaid ?? 0)}
                              </div>
                              <div>
                                <span className="text-muted-foreground">OH:</span>{" "}
                                <FieldHelp label="Overhead" meaning="Overhead paid this month." formula="manualOH + thirdParty (if enabled)" context="Fixed monthly cost." />
                                {money(row.overheadPaid ?? 0)}
                              </div>
                              <div>
                                <span className="text-muted-foreground">Comm:</span>{" "}
                                <FieldHelp label="Commissions" meaning="Commissions paid this month." formula="Σ(base + commission + bonus)" context="All sales team compensation." />
                                {money(row.commissionsPaid ?? 0)}
                              </div>
                              <div>
                                <span className="text-muted-foreground">Mktg:</span>{" "}
                                <FieldHelp label="Marketing" meaning="Marketing costs this month." formula="Σ(salaries) + Σ(expenses)" context="Hourly uses 52/12 conversion." />
                                {money((row.marketingSalaryTotal ?? 0) + (row.marketingExpenseTotal ?? 0))}
                              </div>
                              <div>
                                <span className="text-muted-foreground">Ship L:</span>{" "}
                                <FieldHelp label="Ship Labor" meaning="Shipping labor costs this month." formula="Σ(salaries) + Σ(bonuses)" context="Hourly uses 52/12. Bonuses scale with volume." />
                                {money((row.shippingSalaryTotal ?? 0) + (row.shippingBonusTotal ?? 0))}
                              </div>
                              <div>
                                <span className="text-muted-foreground">Ship M:</span>{" "}
                                <FieldHelp label="Ship Materials" meaning="Shipping materials this month." formula="Σ(materialCostPerPack) × totalMonthlyVolume" context="Always applies, independent of employee toggle." />
                                {money(row.shippingMaterialsTotal ?? 0)}
                              </div>
                              <div>
                                <span className="text-muted-foreground">Debt/ CapEx:</span>{" "}
                                <FieldHelp label="Debt/CapEx" meaning="Debt and CapEx paid this month." formula="debtServiceMonthly + CapEx in this month" context="Debt recurs; CapEx is one-time." />
                                {money((row.debtServicePaid ?? 0) + (row.capexPaid ?? 0))}
                              </div>
                            </>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </MobileOnly>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
