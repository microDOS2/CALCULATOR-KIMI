import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Plus, Trash2, Megaphone, Users, Receipt } from "lucide-react";
import { InfoTooltip, FieldHelp } from "@/components/InfoTooltip";
import { FormulaTooltip } from "@/components/FormulaTooltip";
import type { MarketingEmployee, MarketingExpense, CalculatorState } from "@/types/calculator";
import { money } from "@/lib/calculator";
import { CsvImportCard } from "@/components/CsvImportCard";
import { CsvExportButton } from "@/components/CsvExportButton";

function uid(): string { return Date.now().toString(36) + Math.random().toString(36).slice(2); }

interface MarketingTabProps {
  state: CalculatorState;
  updateState: (patch: Partial<CalculatorState>) => void;
  marketingEmployees: MarketingEmployee[];
  marketingExpenses: MarketingExpense[];
  addMarketingEmployee: () => void;
  removeMarketingEmployee: (id: string) => void;
  updateMarketingEmployee: (id: string, patch: Partial<MarketingEmployee>) => void;
  addMarketingExpense: () => void;
  removeMarketingExpense: (id: string) => void;
  updateMarketingExpense: (id: string, patch: Partial<MarketingExpense>) => void;
}

const categoryColors: Record<string, string> = {
  "Digital Ads": "bg-blue-100 text-blue-700 border-blue-300",
  "Trade Shows": "bg-amber-100 text-amber-700 border-amber-300",
  Content: "bg-violet-100 text-violet-700 border-violet-300",
  PR: "bg-pink-100 text-pink-700 border-pink-300",
  Influencer: "bg-fuchsia-100 text-fuchsia-700 border-fuchsia-300",
  Custom: "bg-slate-100 text-slate-700 border-slate-300",
};

export function MarketingTab({
  state,
  updateState,
  marketingEmployees,
  marketingExpenses,
  addMarketingEmployee,
  removeMarketingEmployee,
  updateMarketingEmployee,
  addMarketingExpense,
  removeMarketingExpense,
  updateMarketingExpense,
}: MarketingTabProps) {
  const [activeSection, setActiveSection] = useState<"employees" | "expenses">("employees");
  const enabled = state.marketingEnabled;

  const totalSalary = marketingEmployees.reduce((s, e) => s + (e.isHourly ? e.hourlyRate * e.hoursPerWeek * 52 / 12 : e.salary), 0);
  const totalExpenses = marketingExpenses.reduce((s, e) => s + e.amount, 0);
  const grandTotal = totalSalary + totalExpenses;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Megaphone className="h-6 w-6 text-pink-600" />
            Marketing
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Marketing team salaries and channel-tied expenditures
          </p>
        </div>
        <div className="flex items-center gap-3 bg-pink-50 dark:bg-pink-950/30 px-4 py-2 rounded-lg border border-pink-200 dark:border-pink-800">
          <Switch
            checked={enabled}
            onCheckedChange={(v) => updateState({ marketingEnabled: v })}
          />
          <Label className="text-sm font-medium cursor-pointer">
            {enabled ? "Enabled" : "Disabled (Outsourced)"}
          </Label>
          <InfoTooltip text="Toggle to include or exclude all marketing costs from calculations. When disabled, marketing costs are $0 — account for outsourced marketing through the Third Party tab." label="Marketing Toggle" />
        </div>
      </div>

      {!enabled && (
        <Card className="border-dashed border-2 border-pink-200 bg-pink-50/30 dark:bg-pink-950/10">
          <CardContent className="py-8 text-center">
            <Megaphone className="h-10 w-10 text-pink-300 mx-auto mb-3" />
            <p className="text-muted-foreground font-medium">Marketing is outsourced</p>
            <p className="text-xs text-muted-foreground mt-1">
              All marketing costs are excluded. Account for outsourced marketing through the Third Party tab.
            </p>
          </CardContent>
        </Card>
      )}

      {enabled && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Card className="border-l-4 border-l-pink-500 shadow-md bg-gradient-to-br from-white to-pink-50/40">
              <CardContent className="p-4 text-center">
                <FormulaTooltip
                  label="Team Salaries"
                  formula={`Σ(Employee Monthly Cost) = ${money(totalSalary)}\nHourly: rate × hrs/week × 52 / 12\nSalary: fixed monthly amount`}
                  meaning="Sum of all marketing employee base salaries per month. These are fixed costs — paid regardless of sales volume."
                  context="Each employee's salary is set individually below. Hourly employees convert to monthly via rate × hours/week × 52 weeks ÷ 12 months."
                >
                  <p className="text-2xl font-bold text-pink-700 cursor-help">{money(totalSalary)}</p>
                </FormulaTooltip>
                <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                  Team Salaries/mo
                  <InfoTooltip text="Sum of all marketing employee base salaries per month. These are fixed costs — paid regardless of sales volume. Each employee's salary is set individually below." label="Team Salaries" />
                </p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-fuchsia-500 shadow-md bg-gradient-to-br from-white to-fuchsia-50/40">
              <CardContent className="p-4 text-center">
                <FormulaTooltip
                  label="Expenditures"
                  formula={`Σ(Expense Amount) = ${money(totalExpenses)}\nAcross all ${marketingExpenses.length} expense line items`}
                  meaning="Sum of all marketing expenses per month, before channel filtering."
                  context="An expense only counts toward a channel's total if that channel's checkbox is checked below."
                >
                  <p className="text-2xl font-bold text-fuchsia-700 cursor-help">{money(totalExpenses)}</p>
                </FormulaTooltip>
                <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                  Expenditures/mo
                  <InfoTooltip text="Sum of all marketing expenses per month, filtered by channel. An expense only counts toward a channel's total if that channel's checkbox is checked below. Use this to understand marketing spend per channel." label="Marketing Expenditures" />
                </p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-rose-500 shadow-md bg-gradient-to-br from-white to-rose-50/40">
              <CardContent className="p-4 text-center">
                <FormulaTooltip
                  label="Total Marketing"
                  formula={`Team Salaries + Expenditures = ${money(totalSalary)} + ${money(totalExpenses)} = ${money(grandTotal)}`}
                  meaning="Combined monthly marketing cost. Feeds into cash flow and operating profit."
                  context="This is a fixed + semi-variable cost driver. Salaries are fixed; some expenses may scale with channel activity."
                >
                  <p className="text-2xl font-bold text-rose-700 cursor-help">{money(grandTotal)}</p>
                </FormulaTooltip>
                <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                  Total Marketing/mo
                  <InfoTooltip text="Combined monthly marketing cost = Team Salaries + Expenditures. This feeds into the Executive Dashboard as a cost driver and affects operating profit calculations for each channel that carries marketing overhead." label="Total Marketing Cost" />
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Section Tabs */}
          <div className="flex items-center gap-2 border-b pb-2">
            <Button
              variant={activeSection === "employees" ? "default" : "ghost"}
              size="sm"
              onClick={() => setActiveSection("employees")}
              className="gap-1"
            >
              <Users className="h-4 w-4" /> Team ({marketingEmployees.length})
            </Button>
            <Button
              variant={activeSection === "expenses" ? "default" : "ghost"}
              size="sm"
              onClick={() => setActiveSection("expenses")}
              className="gap-1"
            >
              <Receipt className="h-4 w-4" /> Expenses ({marketingExpenses.length})
            </Button>
          </div>

          {/* Employees Section */}
          {activeSection === "employees" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  Marketing Employees
                  <InfoTooltip text="Fixed-cost marketing team members. Each has a name, title, and monthly base salary. These salaries are overhead — paid regardless of sales volume. They differ from marketing expenses which are variable channel-tied expenditures." label="Marketing Employees" />
                </h3>
                <Button size="sm" variant="outline" onClick={addMarketingEmployee}>
                  <Plus className="h-4 w-4 mr-1" /> Add Employee
                </Button>
              </div>

              {/* CSV Import / Export */}
              <div className="flex items-center gap-2 flex-wrap">
                <CsvExportButton
                  data={marketingEmployees.map((e) => ({
                    name: e.name,
                    title: e.title,
                    isHourly: e.isHourly,
                    salary: e.salary,
                    hourlyRate: e.hourlyRate,
                    hoursPerWeek: e.hoursPerWeek,
                  }))}
                  columns={[
                    { key: "name", header: "name" },
                    { key: "title", header: "title" },
                    { key: "isHourly", header: "isHourly" },
                    { key: "salary", header: "salary" },
                    { key: "hourlyRate", header: "hourlyRate" },
                    { key: "hoursPerWeek", header: "hoursPerWeek" },
                  ]}
                  filename="marketing-employees.csv"
                  label="Export Employees"
                  tooltip="Download all marketing employees as a CSV file. Use this as a backup or to transfer data to another scenario."
                />
              </div>

              <CsvImportCard
                title="Import Marketing Employees"
                tooltip="Upload a CSV file or paste CSV text to bulk-import marketing employees. Each row becomes one employee. Use the Download Template button to see the exact format."
                entityName="employee"
                columns={[
                  { key: "name", header: "name", type: "string", required: true, example: "Jane Smith" },
                  { key: "title", header: "title", type: "string", required: false, example: "Marketing Manager" },
                  { key: "isHourly", header: "isHourly", type: "boolean", required: false, example: "false" },
                  { key: "salary", header: "salary", type: "number", required: false, example: "5000" },
                  { key: "hourlyRate", header: "hourlyRate", type: "number", required: false, example: "25" },
                  { key: "hoursPerWeek", header: "hoursPerWeek", type: "number", required: false, example: "40" },
                ]}
                onImport={(rows) => {
                  const newEmployees: MarketingEmployee[] = rows.map((r) => ({
                    id: uid(),
                    name: r.name || "Imported Employee",
                    title: r.title || "",
                    isHourly: r.isHourly?.toLowerCase() === "true" || r.isHourly === "1",
                    salary: parseFloat(r.salary) || 0,
                    hourlyRate: parseFloat(r.hourlyRate) || 0,
                    hoursPerWeek: parseFloat(r.hoursPerWeek) || 40,
                  }));
                  updateState({
                    marketingEmployees: [...state.marketingEmployees, ...newEmployees],
                  });
                }}
              />

              {marketingEmployees.length === 0 && (
                <Card className="border-dashed">
                  <CardContent className="py-6 text-center text-muted-foreground text-sm">
                    No marketing employees. Click "Add Employee" or use the Import tool above to add team members.
                  </CardContent>
                </Card>
              )}

              {marketingEmployees.map((emp) => {
                const computedMonthly = emp.isHourly ? emp.hourlyRate * emp.hoursPerWeek * 52 / 12 : emp.salary;
                return (
                <Card key={emp.id}>
                  <CardContent className="p-3 space-y-3">
                    {/* Row 1: Name, Title, Hourly toggle */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                      <div className="relative">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground font-medium">NAME</span>
                        <div className="flex items-center">
                          <Input value={emp.name} onChange={(e) => updateMarketingEmployee(emp.id, { name: e.target.value })} className="pt-5 flex-1" placeholder="Employee Name" title="Employee's full name" />
                          <FieldHelp label="Employee Name" meaning="Display name for this marketing team member. Used in reports and CSV exports." />
                        </div>
                      </div>
                      <div className="relative">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground font-medium">TITLE</span>
                        <div className="flex items-center">
                          <Input value={emp.title} onChange={(e) => updateMarketingEmployee(emp.id, { title: e.target.value })} className="pt-5 flex-1" placeholder="e.g. Marketing Manager" title="Job title or role" />
                          <FieldHelp label="Job Title" meaning="Role description (e.g., Marketing Manager, Content Writer, Paid Ads Specialist). For reference only — does not affect calculations." />
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Label className="flex items-center gap-2 text-xs cursor-pointer">
                          <Switch checked={emp.isHourly} onCheckedChange={(v) => updateMarketingEmployee(emp.id, { isHourly: v })} />
                          <span className={emp.isHourly ? "font-medium text-pink-700" : "text-muted-foreground"}>
                            {emp.isHourly ? "Hourly" : "Salary"}
                          </span>
                        </Label>
                        <FieldHelp
                          label="Salary vs Hourly"
                          meaning="Toggle between fixed monthly salary and hourly rate computation."
                          formula={`Hourly → Monthly = rate × hrs/week × 52 / 12\nSalary → Monthly = fixed amount`}
                          context="Use hourly for part-time staff, contractors, or seasonal workers. Use salary for full-time employees."
                        />
                      </div>
                      <div className="flex items-end gap-2">
                        <div className="flex-1 text-xs text-muted-foreground pb-2">
                          <FormulaTooltip
                            label="Computed Monthly Cost"
                            formula={emp.isHourly
                              ? `${emp.hourlyRate} × ${emp.hoursPerWeek} hrs/week × 52 / 12 = ${money(computedMonthly)}/mo`
                              : `Fixed salary = ${money(emp.salary)}/mo`
                            }
                            meaning={emp.isHourly
                              ? "Hourly rate converted to equivalent monthly cost."
                              : "Fixed monthly base salary."
                            }
                            context={`Annual equivalent: ${money(computedMonthly * 12)}`}
                          >
                            <span className="text-pink-700 font-medium cursor-help">{money(computedMonthly)}/mo</span>
                          </FormulaTooltip>
                          {emp.isHourly && <span className="text-[10px] ml-1">(computed)</span>}
                        </div>
                        <Button size="sm" variant="ghost" className="text-destructive" onClick={() => removeMarketingEmployee(emp.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Row 2: Salary OR Hourly inputs */}
                    {!emp.isHourly ? (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="relative">
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground font-medium">SALARY/MO</span>
                          <div className="relative flex items-center">
                            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">$</span>
                            <Input type="number" step="100" value={emp.salary} onChange={(e) => updateMarketingEmployee(emp.id, { salary: Number(e.target.value) })} className="pl-5 pt-5 flex-1" placeholder="0" title="Monthly base salary before taxes and bonuses" />
                            <FieldHelp
                              label="Monthly Salary"
                              meaning="Fixed monthly base salary in dollars. Paid every month regardless of hours worked or sales volume."
                              formula={`Monthly = $${emp.salary}\nAnnual = $${emp.salary} × 12 = ${money(emp.salary * 12)}`}
                              context="This is a fixed overhead cost. Affects cash flow and operating profit."
                            />
                          </div>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground pt-5">
                          Annual: <span className="font-medium text-pink-700">{money(emp.salary * 12)}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="relative">
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground font-medium">HOURLY RATE</span>
                          <div className="relative flex items-center">
                            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">$</span>
                            <Input type="number" step="0.50" value={emp.hourlyRate} onChange={(e) => updateMarketingEmployee(emp.id, { hourlyRate: Number(e.target.value) })} className="pl-5 pt-5 flex-1" placeholder="0.00" title="Hourly wage rate before taxes" />
                            <FieldHelp
                              label="Hourly Rate"
                              meaning="Dollar amount paid per hour worked."
                              formula={`Monthly = ${emp.hourlyRate} × ${emp.hoursPerWeek} × 52 / 12 = ${money(computedMonthly)}`}
                              context="Used to compute equivalent monthly cost for cash flow. Higher rate increases fixed overhead."
                            />
                          </div>
                        </div>
                        <div className="relative">
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground font-medium">HOURS/WEEK</span>
                          <div className="flex items-center">
                            <Input type="number" step="1" value={emp.hoursPerWeek} onChange={(e) => updateMarketingEmployee(emp.id, { hoursPerWeek: Number(e.target.value) })} className="pt-5 flex-1" placeholder="40" title="Average hours worked per week" />
                            <FieldHelp
                              label="Hours per Week"
                              meaning="Average weekly hours this employee works."
                              formula={`Monthly = rate × ${emp.hoursPerWeek} hrs × 52 weeks / 12 months`}
                              context="Standard full-time = 40 hrs/week. Part-time = 20-30. Used with hourly rate to compute monthly equivalent."
                            />
                          </div>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground pt-5">
                          Computed: <span className="font-medium text-pink-700">{money(computedMonthly)}/mo</span>
                          <span className="text-[10px] ml-1">({emp.hourlyRate > 0 ? `${emp.hoursPerWeek}hrs x $${emp.hourlyRate}/hr x 52 / 12` : "set rate & hours"})</span>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
              })}
            </div>
          )}

          {/* Expenses Section */}
          {activeSection === "expenses" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  Marketing Expenditures
                  <InfoTooltip text="Variable marketing costs tied to specific channels. Each expense has a category (Digital Ads, Trade Shows, Content, PR, Influencer, Custom), a description, a monthly amount, and channel attribution. Unlike employee salaries, these can be toggled per-channel — so you can attribute Google Ads spend to Retail only, while trade show costs go to Wholesale." label="Marketing Expenditures" />
                </h3>
                <Button size="sm" variant="outline" onClick={addMarketingExpense}>
                  <Plus className="h-4 w-4 mr-1" /> Add Expense
                </Button>
              </div>

              {/* CSV Import / Export */}
              <div className="flex items-center gap-2 flex-wrap">
                <CsvExportButton
                  data={marketingExpenses.map((e) => ({
                    category: e.category,
                    name: e.name,
                    amount: e.amount,
                    channelR: e.channels.retail,
                    channelW: e.channels.wholesale,
                    channelD: e.channels.distributor,
                  }))}
                  columns={[
                    { key: "category", header: "category" },
                    { key: "name", header: "name" },
                    { key: "amount", header: "amount" },
                    { key: "channelR", header: "channelR" },
                    { key: "channelW", header: "channelW" },
                    { key: "channelD", header: "channelD" },
                  ]}
                  filename="marketing-expenses.csv"
                  label="Export Expenses"
                  tooltip="Download all marketing expenses as a CSV file."
                />
              </div>

              <CsvImportCard
                title="Import Marketing Expenses"
                tooltip="Upload a CSV file or paste CSV text to bulk-import marketing expenses. Each row becomes one expense line item. Categories: Digital Ads, Trade Shows, Content, PR, Influencer, Custom."
                entityName="expense"
                columns={[
                  { key: "category", header: "category", type: "string", required: true, example: "Digital Ads" },
                  { key: "name", header: "name", type: "string", required: true, example: "Google Ads Q1" },
                  { key: "amount", header: "amount", type: "number", required: true, example: "2500" },
                  { key: "channelR", header: "channelR", type: "boolean", required: false, example: "true" },
                  { key: "channelW", header: "channelW", type: "boolean", required: false, example: "false" },
                  { key: "channelD", header: "channelD", type: "boolean", required: false, example: "false" },
                ]}
                onImport={(rows) => {
                  const validCategories = ["Digital Ads", "Trade Shows", "Content", "PR", "Influencer", "Custom"] as const;
                  const newExpenses: MarketingExpense[] = rows.map((r) => ({
                    id: uid(),
                    category: (validCategories as readonly string[]).includes(r.category) ? (r.category as typeof validCategories[number]) : "Custom",
                    name: r.name || "Imported Expense",
                    amount: parseFloat(r.amount) || 0,
                    channels: {
                      retail: r.channelR?.toLowerCase() === "true" || r.channelR === "1",
                      wholesale: r.channelW?.toLowerCase() === "true" || r.channelW === "1",
                      distributor: r.channelD?.toLowerCase() === "true" || r.channelD === "1",
                    },
                  }));
                  updateState({
                    marketingExpenses: [...state.marketingExpenses, ...newExpenses],
                  });
                }}
              />

              {marketingExpenses.length === 0 && (
                <Card className="border-dashed">
                  <CardContent className="py-6 text-center text-muted-foreground text-sm">
                    No marketing expenses. Click "Add Expense" or use the Import tool above to add expenditure categories.
                  </CardContent>
                </Card>
              )}

              {marketingExpenses.map((exp) => (
                <Card key={exp.id}>
                  <CardContent className="p-3 space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                      <div className="relative">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground font-medium">CATEGORY</span>
                        <div className="flex items-center">
                          <Select value={exp.category} onValueChange={(v) => updateMarketingExpense(exp.id, { category: v as MarketingExpense["category"] })}>
                            <SelectTrigger className="pt-5 h-12 flex-1"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Digital Ads">Digital Ads</SelectItem>
                              <SelectItem value="Trade Shows">Trade Shows</SelectItem>
                              <SelectItem value="Content">Content</SelectItem>
                              <SelectItem value="PR">PR</SelectItem>
                              <SelectItem value="Influencer">Influencer</SelectItem>
                              <SelectItem value="Custom">Custom</SelectItem>
                            </SelectContent>
                          </Select>
                          <FieldHelp label="Category" meaning="Expense classification. Used for color-coding and filtering. Does not directly affect calculations — the amount and channel attribution do." />
                        </div>
                      </div>
                      <div className="relative">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground font-medium">DESCRIPTION</span>
                        <div className="flex items-center">
                          <Input value={exp.name} onChange={(e) => updateMarketingExpense(exp.id, { name: e.target.value })} className="pt-5 flex-1" placeholder="e.g. Google Ads Q1" title="Descriptive name for this expenditure line item" />
                          <FieldHelp label="Description" meaning="Free-form name for this expense line. Used in reports and CSV exports. Does not affect calculations." />
                        </div>
                      </div>
                      <div className="relative">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground font-medium">AMOUNT/MO</span>
                        <div className="relative flex items-center">
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">$</span>
                          <Input type="number" step="100" value={exp.amount} onChange={(e) => updateMarketingExpense(exp.id, { amount: Number(e.target.value) })} className="pl-5 pt-5 flex-1" placeholder="0" title="Monthly spend for this line item" />
                          <FieldHelp
                            label="Monthly Amount"
                            meaning="Dollar amount spent per month on this marketing activity."
                            formula={`Annual = $${exp.amount} × 12 = ${money(exp.amount * 12)}`}
                            context="This is a variable/semi-fixed marketing cost. Affects total marketing spend and cash flow. Higher amounts reduce operating profit."
                          />
                        </div>
                      </div>
                      <div className="flex items-end gap-2">
                        <Badge variant="outline" className={`${categoryColors[exp.category]} text-[10px]`}>
                          {exp.category}
                        </Badge>
                        <Button size="sm" variant="ghost" className="text-destructive ml-auto" onClick={() => removeMarketingExpense(exp.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Channel Toggles */}
                    <div className="flex items-center gap-4 pt-1 border-t">
                      <span className="text-xs text-muted-foreground">Applies to:</span>
                      {[
                        { key: "retail" as const, label: "Retail", color: "data-[state=checked]:bg-indigo-600" },
                        { key: "wholesale" as const, label: "Wholesale", color: "data-[state=checked]:bg-teal-600" },
                        { key: "distributor" as const, label: "Distributor", color: "data-[state=checked]:bg-teal-600" },
                      ].map((ch) => (
                        <Label key={ch.key} className="flex items-center gap-1.5 text-xs cursor-pointer">
                          <Checkbox
                            checked={exp.channels[ch.key]}
                            onCheckedChange={(v) => updateMarketingExpense(exp.id, { channels: { ...exp.channels, [ch.key]: !!v } })}
                            className={ch.color}
                          />
                          {ch.label}
                        </Label>
                      ))}
                      <FieldHelp
                        label="Channel Attribution"
                        meaning="Select which channels this marketing expense is tied to."
                        formula={`Retail total += ${exp.channels.retail ? money(exp.amount) : "$0"}\nWholesale total += ${exp.channels.wholesale ? money(exp.amount) : "$0"}\nDistributor total += ${exp.channels.distributor ? money(exp.amount) : "$0"}`}
                        context="Only included channels will have this cost attributed in per-channel summaries. Use this to understand marketing ROI per channel."
                      />
                    </div>
                  </CardContent>
                </Card>
              ))}

              {/* Expense Summary Table */}
              {marketingExpenses.length > 0 && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      Expenditure Summary by Channel
                      <InfoTooltip text="Marketing expenses summed per channel. Only expenses with a channel's checkbox checked are included in that channel's total. Use this to see which channel consumes the most marketing budget and to evaluate marketing ROI per channel." label="Channel Summary" />
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-xs">
                            <span className="flex items-center gap-1">
                              Channel
                              <FieldHelp label="Channel" meaning="Sales channel being analyzed." />
                            </span>
                          </TableHead>
                          <TableHead className="text-xs text-right">
                            <span className="flex items-center justify-end gap-1">
                              Monthly
                              <FieldHelp label="Monthly" meaning="Sum of all expenses attributed to this channel per month." />
                            </span>
                          </TableHead>
                          <TableHead className="text-xs text-right">
                            <span className="flex items-center justify-end gap-1">
                              Annual
                              <FieldHelp label="Annual" meaning="Monthly channel total × 12 months." />
                            </span>
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {[
                          { label: "Retail", amount: marketingExpenses.filter((e) => e.channels.retail).reduce((s, e) => s + e.amount, 0) },
                          { label: "Wholesale", amount: marketingExpenses.filter((e) => e.channels.wholesale).reduce((s, e) => s + e.amount, 0) },
                          { label: "Distributor", amount: marketingExpenses.filter((e) => e.channels.distributor).reduce((s, e) => s + e.amount, 0) },
                        ].map((row) => (
                          <TableRow key={row.label}>
                            <TableCell className="text-xs">
                              <FormulaTooltip label={row.label} formula={`Σ(Expense Amount where ${row.label}=true) = ${money(row.amount)}`} meaning={`Total monthly marketing spend attributed to the ${row.label} channel.`}>
                                <span className="cursor-help">{row.label}</span>
                              </FormulaTooltip>
                            </TableCell>
                            <TableCell className="text-xs text-right">
                              <FormulaTooltip label={`${row.label} Monthly`} formula={`${money(row.amount)}/mo`} meaning={`Monthly marketing cost for ${row.label}.`}>
                                <span className="cursor-help">{money(row.amount)}</span>
                              </FormulaTooltip>
                            </TableCell>
                            <TableCell className="text-xs text-right">
                              <FormulaTooltip label={`${row.label} Annual`} formula={`${money(row.amount)} × 12 = ${money(row.amount * 12)}`} meaning={`Annual marketing cost for ${row.label}.`}>
                                <span className="cursor-help">{money(row.amount * 12)}</span>
                              </FormulaTooltip>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
