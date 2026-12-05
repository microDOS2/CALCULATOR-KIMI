import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Plus, Trash2, Truck, PackageCheck, ExternalLink, Box, Package, Container, AlertTriangle } from "lucide-react";
import { InfoTooltip } from "@/components/InfoTooltip";
import type { ShippingEmployee, ShippingMaterial, CalculatorState } from "@/types/calculator";
import { money } from "@/lib/calculator";
import { CsvImportCard } from "@/components/CsvImportCard";
import { CsvExportButton } from "@/components/CsvExportButton";

function uid(): string { return Date.now().toString(36) + Math.random().toString(36).slice(2); }

interface ShippingEmployeesTabProps {
  state: CalculatorState;
  updateState: (patch: Partial<CalculatorState>) => void;
  shippingEmployees: ShippingEmployee[];
  shippingMaterials: ShippingMaterial[];
  addShippingEmployee: () => void;
  removeShippingEmployee: (id: string) => void;
  updateShippingEmployee: (id: string, patch: Partial<ShippingEmployee>) => void;
  addShippingMaterial: () => void;
  removeShippingMaterial: (id: string) => void;
  updateShippingMaterial: (id: string, patch: Partial<ShippingMaterial>) => void;
}

export function ShippingEmployeesTab({
  state,
  updateState,
  shippingEmployees,
  shippingMaterials,
  addShippingEmployee,
  removeShippingEmployee,
  updateShippingEmployee,
  addShippingMaterial,
  removeShippingMaterial,
  updateShippingMaterial,
}: ShippingEmployeesTabProps) {
  const enabled = state.shippingEmployeesEnabled;

  const totalSalary = shippingEmployees.reduce((s, e) => s + (e.isHourly ? e.hourlyRate * e.hoursPerWeek * 52 / 12 : e.salary), 0);
  const totalPerItem = shippingEmployees.reduce((s, e) => s + (e.perItemBonusEnabled ? e.perItemBonus : 0), 0);
  const totalMaterials = shippingMaterials.reduce((s, m) => s + m.costPerPack, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Truck className="h-6 w-6 text-cyan-600" />
            Shipping & Logistics
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            In-house shipping: carrier cost, materials, and personnel
          </p>
        </div>
        <div className="flex items-center gap-3 bg-cyan-50 dark:bg-cyan-950/30 px-4 py-2 rounded-lg border border-cyan-200 dark:border-cyan-800">
          <Switch
            checked={enabled}
            onCheckedChange={(v) => updateState({ shippingEmployeesEnabled: v })}
            aria-label="Toggle in-house shipping versus outsourced"
          />
          <Label className="text-sm font-medium cursor-pointer">
            {enabled ? "In-House Shipping" : "Outsourced (Use Third Party)"}
          </Label>
          <InfoTooltip text="Toggle to switch between in-house shipping (all costs below) and outsourced shipping (account for through Third Party tab). When outsourced, all shipping employee and material costs are $0." label="Shipping Toggle" />
        </div>
      </div>

      {!enabled && (
        <Card className="border-dashed border-2 border-cyan-200 bg-cyan-50/30 dark:bg-cyan-950/10">
          <CardContent className="py-8 text-center">
            <Truck className="h-10 w-10 text-cyan-300 mx-auto mb-3" />
            <p className="text-muted-foreground font-medium">Shipping is outsourced</p>
            <p className="text-xs text-muted-foreground mt-1">
              All shipping employee and material costs are excluded.
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Account for outsourced logistics through the Third Party tab.
            </p>
          </CardContent>
        </Card>
      )}

      {enabled && (
        <>
          {/* Per-Channel Carrier Costs */}
          <Card className="border-l-4 border-l-amber-500 shadow-md bg-gradient-to-br from-white to-amber-50/40">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <ExternalLink className="h-4 w-4 text-amber-600" />
                Per-Channel Carrier Shipping Costs
                <InfoTooltip text="Each channel uses a different shipping method. Retail = individual consumer parcels. Wholesale = pallets or large boxes to retailers. Distributor = freight/LTL to distribution centers. Only Retail has a default — Wholesale and Distributor MUST be set by you based on your actual freight costs." label="Per-Channel Shipping" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Retail */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5">
                    <Package className="h-3.5 w-3.5 text-indigo-500" />
                    <p className="text-[10px] text-muted-foreground font-medium">RETAIL — CONSUMER PARCEL</p>
                  </div>
                  <div className="relative">
                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">$</span>
                    <Input
                      id="ship-emp-retail"
                      type="number"
                      step="0.01"
                      inputMode="decimal"
                      value={state.shippingPerPack}
                      onChange={(e) => updateState({ shippingPerPack: Math.max(0, Number(e.target.value)) })}
                      className="pl-5 h-9 font-bold text-indigo-700"
                      placeholder="0.00"
                    />
                  </div>
                  <span className="text-[10px] bg-green-100 text-green-700 px-1.5 py-0.5 rounded font-medium">Default: $2.50</span>
                </div>

                {/* Wholesale */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5">
                    <Container className="h-3.5 w-3.5 text-teal-500" />
                    <p className="text-[10px] text-muted-foreground font-medium">WHOLESALE — PALLET/FREIGHT</p>
                  </div>
                  <div className="relative">
                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">$</span>
                    <Input
                      id="ship-emp-wholesale"
                      type="number"
                      step="0.01"
                      inputMode="decimal"
                      value={state.shippingPerPackW}
                      onChange={(e) => updateState({ shippingPerPackW: Math.max(0, Number(e.target.value)) })}
                      className="pl-5 h-9 font-bold text-teal-700"
                      placeholder="Enter cost..."
                    />
                  </div>
                  {state.shippingPerPackW === 0 ? (
                    <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-medium flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3" /> Must be defined by user
                    </span>
                  ) : (
                    <span className="text-[10px] bg-green-100 text-green-700 px-1.5 py-0.5 rounded font-medium">User defined</span>
                  )}
                </div>

                {/* Distributor */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5">
                    <Container className="h-3.5 w-3.5 text-teal-700" />
                    <p className="text-[10px] text-muted-foreground font-medium">DISTRIBUTOR — FREIGHT/LTL</p>
                  </div>
                  <div className="relative">
                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">$</span>
                    <Input
                      id="ship-emp-distributor"
                      type="number"
                      step="0.01"
                      inputMode="decimal"
                      value={state.shippingPerPackD}
                      onChange={(e) => updateState({ shippingPerPackD: Math.max(0, Number(e.target.value)) })}
                      className="pl-5 h-9 font-bold text-teal-800"
                      placeholder="Enter cost..."
                    />
                  </div>
                  {state.shippingPerPackD === 0 ? (
                    <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-medium flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3" /> Must be defined by user
                    </span>
                  ) : (
                    <span className="text-[10px] bg-green-100 text-green-700 px-1.5 py-0.5 rounded font-medium">User defined</span>
                  )}
                </div>
              </div>

              {/* Master toggle + model */}
              <div className="flex items-center gap-4 mt-4 pt-3 border-t flex-wrap">
                <Label className="flex items-center gap-2 text-sm cursor-pointer">
                  <Checkbox
                    checked={state.includeShip}
                    onCheckedChange={(v) => updateState({ includeShip: !!v })}
                    className="data-[state=checked]:bg-green-600"
                    aria-label="Include shipping in COGS"
                  />
                  <span className={state.includeShip ? "text-green-700 font-medium" : "text-red-600 font-medium"}>
                    {state.includeShip ? "Shipping in COGS" : "Shipping not in COGS"}
                  </span>
                </Label>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-muted-foreground">MODEL:</span>
                  <p className={`text-sm font-bold ${state.includeShip ? "text-amber-700" : "text-muted-foreground"}`}>
                    {state.includeShip ? (state.useShippingRateTable ? "Retail Weight Table + W/D Flat" : "Flat Rate Per Channel") : "—"}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => updateState({ useShippingRateTable: !state.useShippingRateTable })}
                  className="text-xs"
                  disabled={!state.includeShip}
                >
                  {state.useShippingRateTable ? "Use Flat Rate" : "Use Rate Table"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Card className="border-l-4 border-l-cyan-500 shadow-md bg-gradient-to-br from-white to-cyan-50/40">
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-cyan-700">{shippingEmployees.length}</p>
                <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                  Team Members
                  <InfoTooltip text="Number of in-house shipping/logistics employees. Each has a base salary and optional per-pack production bonus. These are personnel costs separate from carrier shipping costs and material costs." label="Shipping Team" />
                </p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-sky-500 shadow-md bg-gradient-to-br from-white to-sky-50/40">
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-sky-700">{money(totalSalary)}</p>
                <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                  Base Salaries/mo
                  <InfoTooltip text="Sum of all shipping employee base salaries per month. These are fixed costs paid regardless of how many packs ship. Contrast with per-pack bonuses which are variable costs tied to shipment volume." label="Base Salaries" />
                </p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-teal-500 shadow-md bg-gradient-to-br from-white to-teal-50/40">
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-teal-700">{money(totalPerItem)}</p>
                <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                  Per-Pack Bonus
                  <InfoTooltip text="Total per-pack bonus across all employees who have the bonus enabled. This is a variable cost — the more packs shipped, the higher this cost. Example: 3 employees x $0.25/pack = $0.75/pack total bonus. Paid on every pack shipped through any channel." label="Per-Pack Bonus" />
                </p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-violet-500 shadow-md bg-gradient-to-br from-white to-violet-50/40">
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-violet-700">{money(totalMaterials)}</p>
                <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                  Materials/pack
                  <InfoTooltip text="Sum of all shipping material costs per pack (boxes, tape, labels, bubble wrap, etc.). These are variable costs that scale with shipment volume. Total materials = cost per pack x total monthly packs across all channels." label="Shipping Materials Cost" />
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Shipping Materials Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Box className="h-4 w-4 text-violet-500" />
                Shipping Materials (Variable with Volume)
                <InfoTooltip text="Boxes, tape, labels, bubble wrap, packing peanuts, etc. These are variable costs — the more you ship, the more materials you use. Each material has a per-pack cost that scales with monthly volume. Total materials cost = sum of all per-pack costs × total monthly packs." label="Shipping Materials" />
              </h3>
              <Button size="sm" variant="outline" onClick={addShippingMaterial}>
                <Plus className="h-4 w-4 mr-1" /> Add Material
              </Button>
            </div>

            {/* CSV Import / Export for Materials */}
            <div className="flex items-center gap-2 flex-wrap">
              <CsvExportButton
                data={shippingMaterials.map((m) => ({ name: m.name, costPerPack: m.costPerPack }))}
                columns={[{ key: "name", header: "name" }, { key: "costPerPack", header: "costPerPack" }]}
                filename="shipping-materials.csv"
                label="Export Materials"
                tooltip="Download all shipping materials as a CSV file."
              />
            </div>
            <CsvImportCard
              title="Import Shipping Materials"
              tooltip="Upload a CSV file or paste CSV text to bulk-import shipping materials. Each row becomes one material entry."
              entityName="material"
              columns={[
                { key: "name", header: "name", type: "string", required: true, example: "Corrugated Box 12x10x8" },
                { key: "costPerPack", header: "costPerPack", type: "number", required: true, example: "0.85" },
              ]}
              onImport={(rows) => {
                const newMaterials: ShippingMaterial[] = rows.map((r) => ({
                  id: uid(),
                  name: r.name || "Imported Material",
                  costPerPack: Math.max(0, parseFloat(r.costPerPack) || 0),
                }));
                updateState({ shippingMaterials: [...state.shippingMaterials, ...newMaterials] });
              }}
            />

            {shippingMaterials.length === 0 && (
              <Card className="border-dashed">
                <CardContent className="py-6 text-center text-muted-foreground text-sm">
                  No shipping materials. Click "Add Material" or use the Import tool above to add boxes, tape, labels, etc.
                </CardContent>
              </Card>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {shippingMaterials.map((mat) => (
                <Card key={mat.id}>
                  <CardContent className="p-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <Input
                        id={`mat-name-${mat.id}`}
                        value={mat.name}
                        onChange={(e) => updateShippingMaterial(mat.id, { name: e.target.value })}
                        placeholder="Material name"
                        className="h-8 flex-1"
                        aria-label={`Shipping material name for ${mat.name || 'new material'}`}
                      />
                      <Button size="sm" variant="ghost" className="text-destructive h-8 w-8 p-0" onClick={() => removeShippingMaterial(mat.id)}
                        aria-label={`Remove shipping material ${mat.name || mat.id}`}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">$</span>
                      <Input
                        id={`mat-cost-${mat.id}`}
                        type="number"
                        step="0.01"
                        inputMode="decimal"
                        value={mat.costPerPack}
                        onChange={(e) => updateShippingMaterial(mat.id, { costPerPack: Math.max(0, Number(e.target.value)) })}
                        placeholder="0.00"
                        className="h-8 flex-1"
                        aria-label={`Cost per pack for shipping material ${mat.name || 'new material'}`}
                      />
                      <span className="text-xs text-muted-foreground">/pack</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          <Separator />

          {/* Employee List */}
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Truck className="h-4 w-4 text-cyan-500" />
              Shipping Employees
              <InfoTooltip text="In-house shipping/logistics personnel. Each employee has a fixed monthly base salary plus an optional per-pack production bonus. The bonus is paid on every pack shipped through any channel. Use this to model warehouse staff, packers, fulfillment coordinators, and shipping managers." label="Shipping Employees" />
            </h3>
            <Button size="sm" variant="outline" onClick={addShippingEmployee}>
              <Plus className="h-4 w-4 mr-1" /> Add Employee
            </Button>
          </div>

          {/* CSV Import / Export for Employees */}
          <div className="flex items-center gap-2 flex-wrap">
            <CsvExportButton
              data={shippingEmployees.map((e) => ({
                name: e.name,
                title: e.title,
                isHourly: e.isHourly,
                salary: e.salary,
                hourlyRate: e.hourlyRate,
                hoursPerWeek: e.hoursPerWeek,
                perItemBonus: e.perItemBonus,
                perItemBonusEnabled: e.perItemBonusEnabled,
              }))}
              columns={[
                { key: "name", header: "name" },
                { key: "title", header: "title" },
                { key: "isHourly", header: "isHourly" },
                { key: "salary", header: "salary" },
                { key: "hourlyRate", header: "hourlyRate" },
                { key: "hoursPerWeek", header: "hoursPerWeek" },
                { key: "perItemBonus", header: "perItemBonus" },
                { key: "perItemBonusEnabled", header: "perItemBonusEnabled" },
              ]}
              filename="shipping-employees.csv"
              label="Export Employees"
              tooltip="Download all shipping employees as a CSV file."
            />
          </div>

          <CsvImportCard
            title="Import Shipping Employees"
            tooltip="Upload a CSV file or paste CSV text to bulk-import shipping employees. Each row becomes one employee with optional per-pack production bonus."
            entityName="employee"
            columns={[
              { key: "name", header: "name", type: "string", required: true, example: "Mike Johnson" },
              { key: "title", header: "title", type: "string", required: false, example: "Warehouse Lead" },
              { key: "isHourly", header: "isHourly", type: "boolean", required: false, example: "false" },
              { key: "salary", header: "salary", type: "number", required: false, example: "4200" },
              { key: "hourlyRate", header: "hourlyRate", type: "number", required: false, example: "20" },
              { key: "hoursPerWeek", header: "hoursPerWeek", type: "number", required: false, example: "40" },
              { key: "perItemBonus", header: "perItemBonus", type: "number", required: false, example: "0.25" },
              { key: "perItemBonusEnabled", header: "perItemBonusEnabled", type: "boolean", required: false, example: "true" },
            ]}
            onImport={(rows) => {
              const newEmployees: ShippingEmployee[] = rows.map((r) => ({
                id: uid(),
                name: r.name || "Imported Employee",
                title: r.title || "",
                isHourly: r.isHourly?.toLowerCase() === "true" || r.isHourly === "1",
                salary: Math.max(0, parseFloat(r.salary) || 0),
                hourlyRate: Math.max(0, parseFloat(r.hourlyRate) || 0),
                hoursPerWeek: Math.max(0, parseFloat(r.hoursPerWeek) || 40),
                perItemBonus: Math.max(0, parseFloat(r.perItemBonus) || 0),
                perItemBonusEnabled: r.perItemBonusEnabled?.toLowerCase() === "true" || r.perItemBonusEnabled === "1",
              }));
              updateState({ shippingEmployees: [...state.shippingEmployees, ...newEmployees] });
            }}
          />

          {shippingEmployees.length === 0 && (
            <Card className="border-dashed">
              <CardContent className="py-6 text-center text-muted-foreground text-sm">
                No shipping employees. Click "Add Employee" or use the Import tool above to add team members.
              </CardContent>
            </Card>
          )}

          <div className="space-y-3">
            {shippingEmployees.map((emp) => {
              const computedMonthly = emp.isHourly ? emp.hourlyRate * emp.hoursPerWeek * 52 / 12 : emp.salary;
              return (
              <Card key={emp.id} className="overflow-hidden">
                <CardContent className="p-3 space-y-3">
                  {/* Row 1: Name, Title, Hourly toggle */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div className="relative">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground font-medium">NAME</span>
                      <Input id={`emp-name-${emp.id}`} value={emp.name} onChange={(e) => updateShippingEmployee(emp.id, { name: e.target.value })} className="pt-5" placeholder="Employee Name" title="Employee's full name"
                        aria-label={`Employee name for ${emp.name || 'new employee'}`} />
                    </div>
                    <div className="relative">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground font-medium">ROLE / TITLE</span>
                      <Input id={`emp-title-${emp.id}`} value={emp.title} onChange={(e) => updateShippingEmployee(emp.id, { title: e.target.value })} className="pt-5" placeholder="e.g. Warehouse Lead" title="Job role: Warehouse Lead, Packer, Fulfillment Coordinator, Shipping Manager, etc."
                        aria-label={`Employee title for ${emp.name || 'new employee'}`} />
                    </div>
                    <div className="flex items-center gap-3">
                      <Label className="flex items-center gap-2 text-xs cursor-pointer">
                        <Switch checked={emp.isHourly} onCheckedChange={(v) => updateShippingEmployee(emp.id, { isHourly: v })} aria-label={`Toggle hourly versus salary for ${emp.name || 'new employee'}`} />
                        <span className={emp.isHourly ? "font-medium text-cyan-700" : "text-muted-foreground"}>
                          {emp.isHourly ? "Hourly" : "Salary"}
                        </span>
                      </Label>
                      <InfoTooltip text="Toggle between monthly salary (fixed amount per month) and hourly rate (computed from hours per week). Use hourly for part-time warehouse staff, seasonal packers, or temporary fulfillment help." label="Salary vs Hourly" />
                    </div>
                    <div className="flex items-end gap-2">
                      <div className="flex-1 text-xs text-muted-foreground pb-2">
                        <span className="text-cyan-700 font-medium">{money(computedMonthly)}/mo</span>
                        {emp.isHourly && <span className="text-[10px] ml-1">(computed)</span>}
                        <InfoTooltip text={`${emp.isHourly ? `Hourly rate x ${emp.hoursPerWeek} hrs/week x 52 weeks / 12 months = ${money(computedMonthly)}/mo` : `Fixed monthly salary = ${money(emp.salary)}/mo`}. Annual: ${money(computedMonthly * 12)}`} label="Monthly Cost" />
                      </div>
                      <Button size="sm" variant="ghost" className="text-destructive" onClick={() => removeShippingEmployee(emp.id)}
                        aria-label={`Remove employee ${emp.name || emp.id}`}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Row 2: Salary OR Hourly inputs */}
                  {!emp.isHourly ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="relative">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground font-medium">BASE SALARY/MO</span>
                        <div className="relative">
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">$</span>
                          <Input id={`emp-salary-${emp.id}`} type="number" step="100" inputMode="decimal" value={emp.salary} onChange={(e) => updateShippingEmployee(emp.id, { salary: Math.max(0, Number(e.target.value)) })} className="pl-5 pt-5" placeholder="0" title="Fixed monthly base salary before taxes. Paid regardless of shipment volume."
                            aria-label={`Base monthly salary for ${emp.name || 'new employee'}`} />
                        </div>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground pt-5">
                        Annual: <span className="font-medium text-cyan-700">{money(emp.salary * 12)}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="relative">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground font-medium">HOURLY RATE</span>
                        <div className="relative">
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">$</span>
                          <Input id={`emp-hourly-${emp.id}`} type="number" step="0.50" inputMode="decimal" value={emp.hourlyRate} onChange={(e) => updateShippingEmployee(emp.id, { hourlyRate: Math.max(0, Number(e.target.value)) })} className="pl-5 pt-5" placeholder="0.00" title="Hourly wage rate before taxes"
                            aria-label={`Hourly rate for ${emp.name || 'new employee'}`} />
                        </div>
                      </div>
                      <div className="relative">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground font-medium">HOURS/WEEK</span>
                        <Input id={`emp-hours-${emp.id}`} type="number" step="1" inputMode="decimal" value={emp.hoursPerWeek} onChange={(e) => updateShippingEmployee(emp.id, { hoursPerWeek: Math.max(0, Number(e.target.value)) })} className="pt-5" placeholder="40" title="Average hours worked per week"
                          aria-label={`Hours per week for ${emp.name || 'new employee'}`} />
                      </div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground pt-5">
                        Computed: <span className="font-medium text-cyan-700">{money(computedMonthly)}/mo</span>
                        <span className="text-[10px] ml-1">({emp.hourlyRate > 0 ? `${emp.hoursPerWeek}hrs x $${emp.hourlyRate}/hr x 52 / 12` : "set rate & hours"})</span>
                      </div>
                    </div>
                  )}

                  {/* Row 2: Per-Item Bonus Toggle */}
                  <div className="flex items-center gap-4 pt-2 border-t">
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={emp.perItemBonusEnabled}
                        onCheckedChange={(v) => updateShippingEmployee(emp.id, { perItemBonusEnabled: !!v })}
                        className="data-[state=checked]:bg-cyan-600"
                        aria-label={`Enable production bonus for ${emp.name || 'new employee'}`}
                      />
                      <Label className="text-xs font-medium cursor-pointer flex items-center gap-1">
                        <PackageCheck className="h-3.5 w-3.5" />
                        Production Bonus (per pack shipped)
                      </Label>
                    </div>

                    {emp.perItemBonusEnabled && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">$</span>
                        <Input
                          id={`emp-bonus-${emp.id}`}
                          type="number"
                          step="0.01"
                          inputMode="decimal"
                          value={emp.perItemBonus}
                          onChange={(e) => updateShippingEmployee(emp.id, { perItemBonus: Math.max(0, Number(e.target.value)) })}
                          className="w-24 h-8"
                          placeholder="0.00"
                          aria-label={`Per pack production bonus for ${emp.name || 'new employee'}`}
                        />
                        <span className="text-xs text-muted-foreground">per pack</span>
                        <InfoTooltip text="This is a variable bonus paid per pack shipped. If a pack ships through any channel, this employee earns the bonus. This is separate from their fixed base salary." label="Per-Item Bonus" />
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
            })}
          </div>

          {/* Cost Summary */}
          {shippingEmployees.length > 0 || shippingMaterials.length > 0 ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Total Shipping Cost Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-center">
                  <div>
                    <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                      Carrier
                      <InfoTooltip text="Per-pack carrier cost from the Channels tab (Retail $/pack, Wholesale $/pack, Distributor $/pack). This is what you pay UPS/FedEx/freight per pack. If shipping is excluded from COGS, this shows $0 with a strikethrough." label="Carrier Cost" />
                    </p>
                    <p className={`text-lg font-bold ${state.includeShip ? "text-amber-700" : "text-muted-foreground line-through"}`}>
                      {state.includeShip ? money(state.shippingPerPack) : "$0"}/p
                    </p>
                    {!state.includeShip && <p className="text-[10px] text-red-500">Excluded from COGS</p>}
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                      Materials
                      <InfoTooltip text="Variable cost per pack for shipping materials: boxes, tape, labels, bubble wrap, packing peanuts, etc. Sum of all material costs below. Scales directly with shipment volume — the more you ship, the higher this cost." label="Materials Cost" />
                    </p>
                    <p className="text-lg font-bold text-violet-700">{money(totalMaterials)}/p</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                      Personnel (fixed)
                      <InfoTooltip text="Fixed monthly cost of all shipping employee base salaries. Paid every month regardless of how many packs ship. This is a labor overhead cost separate from carrier and material costs." label="Fixed Personnel" />
                    </p>
                    <p className="text-lg font-bold text-sky-700">{money(totalSalary)}/mo</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                      Personnel (var)
                      <InfoTooltip text="Variable per-pack bonus paid to shipping employees who have the bonus enabled. Paid on every pack shipped through any channel. Example: 2 employees x $0.30/pack bonus = $0.60/pack total variable labor cost." label="Variable Personnel" />
                    </p>
                    <p className="text-lg font-bold text-teal-700">{money(totalPerItem)}/p</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                      Total / pack
                      <InfoTooltip text="Combined per-pack shipping cost = Carrier (if in COGS) + Materials + Per-Pack Bonus. This is the total logistics cost for each pack that leaves your warehouse. Does NOT include the fixed monthly salaries which are overhead." label="Total Per-Pack Cost" />
                    </p>
                    <p className="text-lg font-bold text-cyan-700">
                      {money((state.includeShip ? state.shippingPerPack : 0) + totalMaterials + totalPerItem)}/p
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : null}
        </>
      )}
    </div>
  );
}
