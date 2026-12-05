import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Plus, Trash2 } from "lucide-react";
import type { CommissionState, CalculationResult } from "@/types/calculator";
import { money, pct } from "@/lib/calculator";
import { InfoTooltip, FieldHelp } from "@/components/InfoTooltip";
import { FormulaTooltip, FormulaBadge } from "@/components/FormulaTooltip";

interface CommissionsTabProps {
  commissions: CommissionState;
  result: CalculationResult;
  onAddVP: () => void;
  onRemoveVP: (id: string) => void;
  onUpdateVP: (id: string, patch: Partial<CommissionState["vps"][0]>) => void;
  onAddRSM: () => void;
  onRemoveRSM: (id: string) => void;
  onUpdateRSM: (id: string, patch: Partial<CommissionState["rsms"][0]>) => void;
  onAddSP: () => void;
  onRemoveSP: (id: string) => void;
  onUpdateSP: (id: string, patch: Partial<CommissionState["sps"][0]>) => void;
  onAddBonus: (spId: string) => void;
  onUpdateBonus: (spId: string, bonusId: string, patch: { metric?: string; thresh?: number; amt?: number }) => void;
  onRemoveBonus: (spId: string, bonusId: string) => void;
  onUpdatePresident: (patch: Partial<CommissionState["president"]>) => void;
}

function ChannelChecks({ chW, chD, onChange }: { chW: boolean; chD: boolean; onChange: (p: { chW?: boolean; chD?: boolean }) => void }) {
  return (
    <div className="flex items-center gap-3 flex-wrap">
      <Label className="flex items-center gap-1 text-xs cursor-pointer">
        <Checkbox checked={chW} onCheckedChange={(v) => onChange({ chW: !!v })} /> Wholesale
      </Label>
      <Label className="flex items-center gap-1 text-xs cursor-pointer">
        <Checkbox checked={chD} onCheckedChange={(v) => onChange({ chD: !!v })} /> Distributor
      </Label>
    </div>
  );
}

export function CommissionsTab(props: CommissionsTabProps) {
  const { commissions, result, onAddVP, onRemoveVP, onUpdateVP, onAddRSM, onRemoveRSM, onUpdateRSM,
    onAddSP, onRemoveSP, onUpdateSP, onAddBonus, onUpdateBonus, onRemoveBonus, onUpdatePresident } = props;
  const { president, vps, rsms, sps } = commissions;
  const comm = result.commissionResults;

  return (
    <div className="space-y-6">
      {/* President */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-sm">President of Sales</span>
              <InfoTooltip text="The President of Sales sits at the top of the commission hierarchy and earns an override — a percentage of revenue or a fixed amount per pack sold across all channels they are assigned to. This is a leadership commission paid on top of the team they manage. Set their compensation type (% of revenue or $/pack) and which channels they earn on." label="President of Sales" />
              <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-secondary text-secondary-foreground">Optional</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">Top of commission hierarchy. Earns override on assigned channels.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="space-y-1">
              <Label className="text-xs flex items-center gap-1">
                Role Name
                <FieldHelp label="Role Name" meaning="Descriptive name for this commission role." />
              </Label>
              <Input value={president.name} onChange={(e) => onUpdatePresident({ name: e.target.value })} className="h-8" placeholder="Role Name" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs flex items-center gap-1">
                Comp Type
                <FieldHelp
                  label="Compensation Type"
                  meaning="How the President's override commission is calculated."
                  formula="pctGrossRev = grossRev * (val / 100)\nperPack = units * val"
                  context="Monthly scope. Gross revenue is summed across all assigned SPs (deduplicated so each SP counted once)."
                />
              </Label>
              <Select value={president.type} onValueChange={(v) => onUpdatePresident({ type: v as "pctGrossRev" | "perPack" })}>
                <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pctGrossRev">% of Gross Revenue</SelectItem>
                  <SelectItem value="perPack">$ per Pack Sold</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs flex items-center gap-1">
                Rate
                <FieldHelp
                  label="Commission Rate"
                  meaning={president.type === "pctGrossRev" ? "Percentage of gross revenue paid as override." : "Fixed dollar amount paid per pack sold."}
                  formula={president.type === "pctGrossRev" ? "override = presGrossRev * (val / 100)" : "override = presUnits * val"}
                  context="Monthly scope. Uses deduplicated SP volume/revenue from included VPs."
                />
              </Label>
              <Input type="number" step="0.01" value={president.val} onChange={(e) => onUpdatePresident({ val: Number(e.target.value) })} className="h-8" placeholder="Rate" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs flex items-center gap-1">
                Base Salary/mo
                <FieldHelp
                  label="Base Salary"
                  meaning="Fixed monthly base pay, always paid regardless of sales performance."
                  formula="Total monthly compensation = baseSalary + overridePay"
                  context="Monthly scope. Guaranteed cost even with zero sales."
                />
              </Label>
              <div className="relative">
                <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">$</span>
                <Input type="number" step="100" value={president.baseSalary} onChange={(e) => onUpdatePresident({ baseSalary: Number(e.target.value) })} className="h-8 pl-5" placeholder="Base Salary/mo" />
              </div>
            </div>
          </div>
          <ChannelChecks chW={president.chW} chD={president.chD} onChange={(p) => onUpdatePresident(p)} />
        </CardContent>
      </Card>

      {/* VPs */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-semibold">VPs of Sales</h3>
              <InfoTooltip text="Vice Presidents of Sales manage Regional Sales Managers. Each VP can earn an override commission (percentage of revenue or $/pack) on the channels they are assigned to. You can assign which RSMs report to each VP. Check 'Include in President's Override' if the President should also earn on this VP's sales." label="VPs of Sales" />
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">Manage RSMs. Earn override on assigned channels.</p>
          </div>
          <Button size="sm" variant="outline" onClick={onAddVP}><Plus className="h-4 w-4 mr-1" /> Add VP</Button>
        </div>
        {vps.map((vp) => (
          <Card key={vp.id}>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 flex-1">
                  <div className="space-y-1">
                    <Label className="text-xs">Role Name <FieldHelp label="VP Name" meaning="Descriptive name for this VP role." /></Label>
                    <Input value={vp.name} onChange={(e) => onUpdateVP(vp.id, { name: e.target.value })} className="h-8" placeholder="Role Name" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs flex items-center gap-1">
                      Comp Type
                      <FieldHelp
                        label="VP Compensation Type"
                        meaning="How this VP's override commission is calculated."
                        formula="pctGrossRev = grossRev * (val / 100)\nperPack = units * val"
                        context="Monthly scope. Revenue/volume from assigned SPs, deduplicated (each SP counted once even if assigned to this VP on multiple channels)."
                      />
                    </Label>
                    <Select value={vp.type} onValueChange={(v) => onUpdateVP(vp.id, { type: v as "pctGrossRev" | "perPack" })}>
                      <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pctGrossRev">% of Gross Revenue</SelectItem>
                        <SelectItem value="perPack">$ per Pack Sold</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs flex items-center gap-1">
                      Rate
                      <FieldHelp
                        label="VP Commission Rate"
                        meaning={vp.type === "pctGrossRev" ? "Percentage of gross revenue paid as override." : "Fixed dollar amount paid per pack sold."}
                        formula={vp.type === "pctGrossRev" ? "override = vpGrossRev * (val / 100)" : "override = vpUnits * val"}
                        context="Monthly scope. Based on deduplicated assigned SP grossRev/units."
                      />
                    </Label>
                    <Input type="number" step="0.01" value={vp.val} onChange={(e) => onUpdateVP(vp.id, { val: Number(e.target.value) })} className="h-8" placeholder="Rate" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs flex items-center gap-1">
                      Base Salary/mo
                      <FieldHelp
                        label="VP Base Salary"
                        meaning="Fixed monthly base pay, always paid regardless of team sales."
                        formula="Total monthly = baseSalary + overridePay"
                        context="Monthly scope. Guaranteed cost."
                      />
                    </Label>
                    <div className="relative">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">$</span>
                      <Input type="number" step="100" value={vp.baseSalary} onChange={(e) => onUpdateVP(vp.id, { baseSalary: Number(e.target.value) })} className="h-8 pl-5" placeholder="Base Salary/mo" />
                    </div>
                  </div>
                </div>
                <Button size="sm" variant="ghost" className="text-destructive ml-2" onClick={() => onRemoveVP(vp.id)}><Trash2 className="h-4 w-4" /></Button>
              </div>
              <ChannelChecks chW={vp.chW} chD={vp.chD} onChange={(p) => onUpdateVP(vp.id, p)} />
              <Label className="flex items-center gap-2 text-xs cursor-pointer">
                <Checkbox checked={vp.includePres} onCheckedChange={(v) => onUpdateVP(vp.id, { includePres: !!v })} />
                Include in President&apos;s Override
                <FieldHelp
                  label="Include in President's Override"
                  meaning="Whether this VP's assigned SPs should be counted toward the President's override calculation."
                  formula="President only sees SPs belonging to VPs with includePres=true."
                  context="Hierarchy scope. Enables selective President coverage."
                />
              </Label>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* RSMs */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-semibold">Regional Sales Managers</h3>
              <InfoTooltip text="Regional Sales Managers (RSMs) oversee Salespersons in a specific geographic area or market segment. Each RSM earns an override commission on the channels they cover. Assign each RSM to a VP so the commission hierarchy flows correctly (President -> VP -> RSM -> Salesperson)." label="RSMs" />
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">Oversee salespersons. Earn override. Assign to a VP.</p>
          </div>
          <Button size="sm" variant="outline" onClick={onAddRSM}><Plus className="h-4 w-4 mr-1" /> Add RSM</Button>
        </div>
        {rsms.map((rsm) => (
          <Card key={rsm.id}>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3 flex-1">
                  <div className="space-y-1">
                    <Label className="text-xs">Role Name <FieldHelp label="RSM Name" meaning="Descriptive name for this RSM role." /></Label>
                    <Input value={rsm.name} onChange={(e) => onUpdateRSM(rsm.id, { name: e.target.value })} className="h-8" placeholder="Role Name" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs flex items-center gap-1">
                      Comp Type
                      <FieldHelp
                        label="RSM Compensation Type"
                        meaning="How this RSM's override commission is calculated."
                        formula="pctGrossRev = grossRev * (val / 100)\nperPack = units * val"
                        context="Monthly scope. Only counts SP channels where both RSM and SP are active (intersection)."
                      />
                    </Label>
                    <Select value={rsm.type} onValueChange={(v) => onUpdateRSM(rsm.id, { type: v as "pctGrossRev" | "perPack" })}>
                      <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pctGrossRev">% of Gross Revenue</SelectItem>
                        <SelectItem value="perPack">$ per Pack Sold</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs flex items-center gap-1">
                      Rate
                      <FieldHelp
                        label="RSM Commission Rate"
                        meaning={rsm.type === "pctGrossRev" ? "Percentage of gross revenue paid as override." : "Fixed dollar amount paid per pack sold."}
                        formula={rsm.type === "pctGrossRev" ? "override = rsmGrossRev * (val / 100)" : "override = rsmUnits * val"}
                        context="Monthly scope. Only from assigned SPs, filtered by mutual channel flags (RSM.chX && SP.chX)."
                      />
                    </Label>
                    <Input type="number" step="0.01" value={rsm.val} onChange={(e) => onUpdateRSM(rsm.id, { val: Number(e.target.value) })} className="h-8" placeholder="Rate" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs flex items-center gap-1">
                      Base Salary/mo
                      <FieldHelp
                        label="RSM Base Salary"
                        meaning="Fixed monthly base pay, always paid regardless of team sales."
                        formula="Total monthly = baseSalary + overridePay"
                        context="Monthly scope. Guaranteed cost."
                      />
                    </Label>
                    <div className="relative">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">$</span>
                      <Input type="number" step="100" value={rsm.baseSalary} onChange={(e) => onUpdateRSM(rsm.id, { baseSalary: Number(e.target.value) })} className="h-8 pl-5" placeholder="Base Salary/mo" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs flex items-center gap-1">
                      Assigned VP
                      <FieldHelp label="Assigned VP" meaning="Which VP this RSM reports to in the commission hierarchy." context="Hierarchy scope. Determines upward commission flow." />
                    </Label>
                    <Select value={rsm.assignedVP || "__none__"} onValueChange={(v) => onUpdateRSM(rsm.id, { assignedVP: v === "__none__" ? "" : v })}>
                      <SelectTrigger className="h-8"><SelectValue placeholder="Assign to VP" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">Unassigned</SelectItem>
                        {vps.map((vp) => (<SelectItem key={vp.id} value={vp.id}>{vp.name}</SelectItem>))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Button size="sm" variant="ghost" className="text-destructive ml-2" onClick={() => onRemoveRSM(rsm.id)}><Trash2 className="h-4 w-4" /></Button>
              </div>
              <ChannelChecks chW={rsm.chW} chD={rsm.chD} onChange={(p) => onUpdateRSM(rsm.id, p)} />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Salespersons */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-semibold">Salespersons</h3>
              <InfoTooltip text="Salespersons are the front-line sellers who directly generate revenue. They earn base commission on each sale (percentage of revenue or fixed $/pack) plus performance bonuses when they hit targets. Assign each salesperson to an RSM and optionally to channel-specific VPs. Add target bonuses to incentivize hitting sales milestones." label="Salespersons" />
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">Front-line sellers. Base commission + target bonuses. Assign to RSM.</p>
          </div>
          <Button size="sm" variant="outline" onClick={onAddSP}><Plus className="h-4 w-4 mr-1" /> Add</Button>
        </div>
        {sps.map((sp) => (
          <Card key={sp.id}>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3 flex-1">
                  <div className="space-y-1">
                    <Label className="text-xs">Role Name <FieldHelp label="SP Name" meaning="Descriptive name for this salesperson." /></Label>
                    <Input value={sp.name} onChange={(e) => onUpdateSP(sp.id, { name: e.target.value })} className="h-8" placeholder="Role Name" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs flex items-center gap-1">
                      Comp Type
                      <FieldHelp
                        label="SP Compensation Type"
                        meaning="How this salesperson's base commission is calculated."
                        formula="pctGrossRev = grossRev * (val / 100)\nperPack = units * val"
                        context="Monthly scope. Volume split equally among active SPs per channel."
                      />
                    </Label>
                    <Select value={sp.type} onValueChange={(v) => onUpdateSP(sp.id, { type: v as "pctGrossRev" | "perPack" })}>
                      <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pctGrossRev">% of Gross Revenue</SelectItem>
                        <SelectItem value="perPack">$ per Pack Sold</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs flex items-center gap-1">
                      Rate
                      <FieldHelp
                        label="SP Commission Rate"
                        meaning={sp.type === "pctGrossRev" ? "Percentage of gross revenue paid as commission." : "Fixed dollar amount paid per pack sold."}
                        formula={sp.type === "pctGrossRev" ? "basePay = spGrossRev * (val / 100)" : "basePay = spUnits * val"}
                        context="Monthly scope. spGrossRev = sum of (channel rev / active SPs in that channel)."
                      />
                    </Label>
                    <Input type="number" step="0.01" value={sp.val} onChange={(e) => onUpdateSP(sp.id, { val: Number(e.target.value) })} className="h-8" placeholder="Rate" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs flex items-center gap-1">
                      Base Salary/mo
                      <FieldHelp
                        label="SP Base Salary"
                        meaning="Fixed monthly base pay, always paid regardless of individual sales."
                        formula="Total monthly = baseSalary + basePay + bonusPay"
                        context="Monthly scope. Guaranteed cost."
                      />
                    </Label>
                    <div className="relative">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">$</span>
                      <Input type="number" step="100" value={sp.baseSalary} onChange={(e) => onUpdateSP(sp.id, { baseSalary: Number(e.target.value) })} className="h-8 pl-5" placeholder="Base Salary/mo" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs flex items-center gap-1">
                      Assigned RSM
                      <FieldHelp label="Assigned RSM" meaning="Which RSM this salesperson reports to." context="Hierarchy scope. Determines RSM override eligibility." />
                    </Label>
                    <Select value={sp.assignedRSM || "__none__"} onValueChange={(v) => onUpdateSP(sp.id, { assignedRSM: v === "__none__" ? "" : v })}>
                      <SelectTrigger className="h-8"><SelectValue placeholder="Assign to RSM" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">Unassigned</SelectItem>
                        {rsms.map((rsm) => (<SelectItem key={rsm.id} value={rsm.id}>{rsm.name}</SelectItem>))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Button size="sm" variant="ghost" className="text-destructive ml-2" onClick={() => onRemoveSP(sp.id)}><Trash2 className="h-4 w-4" /></Button>
              </div>
              <ChannelChecks chW={sp.chW} chD={sp.chD} onChange={(p) => onUpdateSP(sp.id, p)} />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {(["R", "W", "D"] as const).map((ch) => (
                  <div key={ch} className="space-y-1">
                    <Label className="text-xs flex items-center gap-1">
                      {ch === "R" ? "Retail" : ch === "W" ? "Wholesale" : "Distributor"} VP
                      <FieldHelp
                        label={`${ch} VP Assignment`}
                        meaning={`Which VP receives override credit for this SP's ${ch === "R" ? "Retail" : ch === "W" ? "Wholesale" : "Distributor"} sales.`}
                        context="Hierarchy scope. Each channel can route to a different VP. Enables channel-specific VP management."
                      />
                    </Label>
                    <Select key={ch} value={sp[`assignedVp_${ch}` as const] || "__none__"}
                      onValueChange={(v) => onUpdateSP(sp.id, { [`assignedVp_${ch}`]: v === "__none__" ? "" : v })}>
                      <SelectTrigger className="h-8">
                        <SelectValue placeholder={`${ch === "R" ? "Retail" : ch === "W" ? "Wholesale" : "Distributor"} -> VP`} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">None</SelectItem>
                        {vps.map((vp) => (<SelectItem key={vp.id} value={vp.id}>{vp.name}</SelectItem>))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
              {/* Bonuses */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium flex items-center gap-1">
                    Target Bonuses
                    <FieldHelp
                      label="Target Bonuses"
                      meaning="Performance-based bonuses awarded when a salesperson hits a threshold on a chosen metric."
                      formula="If metricValue >= thresh: bonus += amt"
                      context="Monthly scope. Evaluated per-SP using their channel-split volume/revenue/profit."
                    />
                  </span>
                  <Button size="sm" variant="ghost" className="h-6 text-xs" onClick={() => onAddBonus(sp.id)}><Plus className="h-3 w-3 mr-1" /> Add</Button>
                </div>
                {sp.bonuses.map((bonus) => (
                  <div key={bonus.id} className="flex items-center gap-2">
                    <div className="space-y-1">
                      <Label className="text-[10px]">Metric <FieldHelp label="Bonus Metric" meaning="Which performance metric triggers the bonus." context="Monthly scope. Uses the SP's aggregated cross-channel value." /></Label>
                      <Select value={bonus.metric} onValueChange={(v) => onUpdateBonus(sp.id, bonus.id, { metric: v })}>
                        <SelectTrigger className="h-8 w-36"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="units">Units Sold</SelectItem>
                          <SelectItem value="grossRev">Gross Revenue</SelectItem>
                          <SelectItem value="grossProfit">Gross Profit</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] flex items-center gap-1">
                        Threshold
                        <FieldHelp
                          label="Bonus Threshold"
                          meaning="Minimum metric value required to trigger this bonus."
                          formula="If sp.metricValue >= thresh: bonus += amt"
                          context="Monthly scope. Inclusive threshold."
                        />
                      </Label>
                      <Input type="number" step="0.01" placeholder="Threshold" value={bonus.thresh}
                        onChange={(e) => onUpdateBonus(sp.id, bonus.id, { thresh: Number(e.target.value) })} className="h-8 w-28" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] flex items-center gap-1">
                        Bonus $
                        <FieldHelp
                          label="Bonus Amount"
                          meaning="Flat dollar amount added to the SP's pay when the threshold is met."
                          formula="bonusPay += amt (one-time per threshold crossing per month)"
                          context="Monthly scope. Flat addition, not tiered."
                        />
                      </Label>
                      <Input type="number" step="0.01" placeholder="Bonus $" value={bonus.amt}
                        onChange={(e) => onUpdateBonus(sp.id, bonus.id, { amt: Number(e.target.value) })} className="h-8 w-28" />
                    </div>
                    <Button size="sm" variant="ghost" className="text-destructive h-8 self-end" onClick={() => onRemoveBonus(sp.id, bonus.id)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Commission Projections Table */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-semibold">Commission Projections</h3>
              <InfoTooltip text="This table projects total commission payouts based on your current inputs. It shows base pay, bonuses, and override amounts for each role in the hierarchy. The hierarchy view (indented rows) shows how commissions flow up: Salespersons earn base + bonuses, RSMs and VPs earn overrides on their team's sales, and the President earns the top-level override. Use this to understand your total sales compensation cost." label="Commission Projections" />
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">Projected payouts by role. Shows base, bonus, and override amounts.</p>
          </div>
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    Role / Name
                    <FieldHelp label="Role / Name" meaning="Commission hierarchy role and assigned name." context="Monthly scope. Indented to show hierarchy." />
                  </TableHead>
                  <TableHead className="text-right">
                    Base Salary
                    <FieldHelp
                      label="Base Salary"
                      meaning="Fixed monthly base pay for this role."
                      formula="From input field above"
                      context="Monthly scope. Always paid. Sum shown in grand total."
                    />
                  </TableHead>
                  <TableHead className="text-right">
                    Comm. / Base
                    <FieldHelp
                      label="Commission / Base Pay"
                      meaning="Variable commission earned by salespersons."
                      formula="SP: basePay = grossRev * (val/100) OR units * val"
                      context="Monthly scope. For SPs only. RSM/VP/President show '-'."
                    />
                  </TableHead>
                  <TableHead className="text-right">
                    Bonuses
                    <FieldHelp
                      label="Bonuses"
                      meaning="Performance bonuses earned by salespersons."
                      formula="Sum of all triggered bonus.amt where metric >= thresh"
                      context="Monthly scope. For SPs only. Evaluated per bonus rule."
                    />
                  </TableHead>
                  <TableHead className="text-right">
                    Override
                    <FieldHelp
                      label="Override Pay"
                      meaning="Leadership commission earned by RSMs, VPs, and President."
                      formula="RSM: override = rsmGrossRev * (val/100) OR rsmUnits * val\nVP: override = vpGrossRev * (val/100) OR vpUnits * val\nPresident: override = presGrossRev * (val/100) OR presUnits * val"
                      context="Monthly scope. Based on deduplicated downstream SP volume/revenue."
                    />
                  </TableHead>
                  <TableHead className="text-right">
                    Total Pay
                    <FieldHelp
                      label="Total Pay"
                      meaning="Complete monthly compensation for this role."
                      formula="SP: baseSalary + basePay + bonusPay\nRSM/VP/President: baseSalary + overridePay"
                      context="Monthly scope. Final cost per role."
                    />
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow className="font-semibold bg-muted/40">
                  <TableCell>
                    {comm.president.name}
                    <FormulaBadge
                      label="President Override"
                      meaning="Top-level override on included VPs' assigned SPs."
                      formula={`${president.type === "pctGrossRev" ? "presGrossRev * (val / 100)" : "presUnits * val"}\n= ${money(comm.president.overridePay)}`}
                      context="Monthly scope. Deduplicated: each SP counted once even if linked via multiple channels."
                    />
                  </TableCell>
                  <TableCell className="text-right">{money(commissions.president.baseSalary)}</TableCell>
                  <TableCell className="text-right">—</TableCell>
                  <TableCell className="text-right">—</TableCell>
                  <TableCell className="text-right">{money(comm.president.overridePay)}</TableCell>
                  <TableCell className="text-right">{money(comm.president.totalPay)}</TableCell>
                </TableRow>
                {comm.vps.map((vp) => (
                  <>
                    <TableRow key={vp.id} className="font-medium">
                      <TableCell className="pl-6">
                        {vp.name}
                        <FormulaBadge
                          label={`${vp.name} Override`}
                          meaning="VP override on assigned SPs."
                          formula={`${vp.type === "pctGrossRev" ? "vpGrossRev * (val / 100)" : "vpUnits * val"}\n= ${money(vp.overridePay)}`}
                          context="Monthly scope. Deduplicated SP count. Each SP counted once even if assigned on multiple channels."
                        />
                      </TableCell>
                      <TableCell className="text-right">{money(commissions.vps.find((v) => v.id === vp.id)?.baseSalary ?? 0)}</TableCell>
                      <TableCell className="text-right">—</TableCell>
                      <TableCell className="text-right">—</TableCell>
                      <TableCell className="text-right">{money(vp.overridePay)}</TableCell>
                      <TableCell className="text-right">{money(vp.totalPay)}</TableCell>
                    </TableRow>
                    {comm.rsms.filter((rsm) => rsm.assignedVP === vp.id).map((rsm) => (
                      <>
                        <TableRow key={rsm.id}>
                          <TableCell className="pl-10">
                            {rsm.name}
                            <FormulaBadge
                              label={`${rsm.name} Override`}
                              meaning="RSM override on assigned SPs, filtered by mutual channels."
                              formula={`${rsm.type === "pctGrossRev" ? "rsmGrossRev * (val / 100)" : "rsmUnits * val"}\n= ${money(rsm.overridePay)}`}
                              context="Monthly scope. Only counts SP channel shares where both RSM and SP have the channel enabled."
                            />
                          </TableCell>
                          <TableCell className="text-right">{money(commissions.rsms.find((r) => r.id === rsm.id)?.baseSalary ?? 0)}</TableCell>
                          <TableCell className="text-right">—</TableCell>
                          <TableCell className="text-right">—</TableCell>
                          <TableCell className="text-right">{money(rsm.overridePay)}</TableCell>
                          <TableCell className="text-right">{money(rsm.totalPay)}</TableCell>
                        </TableRow>
                        {comm.sps.filter((sp) => sp.assignedRSM === rsm.id).map((sp) => (
                          <TableRow key={sp.id} className="italic">
                            <TableCell className="pl-14">
                              {sp.name}
                              <FormulaBadge
                                label={`${sp.name} Pay`}
                                meaning="Front-line salesperson total compensation."
                                formula={`baseSalary + basePay + bonusPay\n= ${money(sp.baseSalary)} + ${money(sp.basePay)} + ${money(sp.bonusPay)} = ${money(sp.totalPay)}`}
                                context="Monthly scope. BasePay from pctGrossRev or perPack. BonusPay from triggered thresholds."
                              />
                            </TableCell>
                            <TableCell className="text-right">{money(commissions.sps.find((s) => s.id === sp.id)?.baseSalary ?? 0)}</TableCell>
                            <TableCell className="text-right">{money(sp.basePay)}</TableCell>
                            <TableCell className="text-right">{money(sp.bonusPay)}</TableCell>
                            <TableCell className="text-right">—</TableCell>
                            <TableCell className="text-right">{money(sp.totalPay)}</TableCell>
                          </TableRow>
                        ))}
                      </>
                    ))}
                  </>
                ))}
                <TableRow className="font-bold border-t-2">
                  <TableCell>
                    Grand Total
                    <FormulaBadge
                      label="Grand Total Commissions"
                      meaning="Sum of all compensation across the entire sales hierarchy."
                      formula="Sum(SP totalPay) + Sum(RSM totalPay) + Sum(VP totalPay) + President totalPay"
                      context="Monthly scope. Includes all base salaries, commissions, bonuses, and overrides."
                    />
                  </TableCell>
                  <TableCell className="text-right">{money(comm.totalBaseSalary)}</TableCell>
                  <TableCell className="text-right">{money(comm.sps.reduce((s, sp) => s + sp.basePay, 0))}</TableCell>
                  <TableCell className="text-right">{money(comm.totalBonus)}</TableCell>
                  <TableCell className="text-right">—</TableCell>
                  <TableCell className="text-right">
                    {money(comm.sps.reduce((s, sp) => s + sp.totalPay, 0) + comm.rsms.reduce((s, r) => s + r.totalPay, 0) + comm.vps.reduce((s, v) => s + v.totalPay, 0) + comm.president.totalPay)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <FormulaTooltip
              label="Total Revenue"
              meaning="Total monthly revenue across all enabled channels driving commission calculations."
              formula="perf.R.rev + perf.W.rev + perf.D.rev"
              context="Monthly scope. Based on monthlyVolumes, not order quantities. Respects includeR/includeW/includeD flags."
            >
              <Card className="bg-muted/30 cursor-help">
                <CardContent className="p-3">
                  <div className="text-xs text-muted-foreground">Total Revenue</div>
                  <div className="text-lg font-bold tabular-nums">{money(comm.totalRevenue)}</div>
                </CardContent>
              </Card>
            </FormulaTooltip>
            <FormulaTooltip
              label="Total Operating Profit"
              meaning="Total monthly operating profit after COGS, shipping, and overhead."
              formula="(monthly.gpR - ohPerPackR - shipPerPackR) * totalPacksR + (monthly.gpW - ohPerPackW - shipPerPackW) * totalPacksW + (monthly.gpD - ohPerPackD - shipPerPackD) * totalPacksD"
              context="Monthly scope. Per-channel operating profit multiplied by monthly pack volume."
            >
              <Card className="bg-muted/30 cursor-help">
                <CardContent className="p-3">
                  <div className="text-xs text-muted-foreground">Total OP</div>
                  <div className="text-lg font-bold tabular-nums">{money(comm.totalOpProfit)}</div>
                </CardContent>
              </Card>
            </FormulaTooltip>
            <FormulaTooltip
              label="Total Commissions"
              meaning="Sum of all sales compensation: base salaries + SP commissions + SP bonuses + all overrides."
              formula="Sum(SP totalPay) + Sum(RSM totalPay) + Sum(VP totalPay) + President totalPay"
              context="Monthly scope. Complete sales org cost."
            >
              <Card className="bg-muted/30 cursor-help">
                <CardContent className="p-3">
                  <div className="text-xs text-muted-foreground">Total Commissions</div>
                  <div className="text-lg font-bold tabular-nums">{money(comm.totalComm)}</div>
                </CardContent>
              </Card>
            </FormulaTooltip>
            <FormulaTooltip
              label="Commission % of Revenue"
              meaning="Total commission cost as a percentage of total revenue."
              formula="totalComm / totalRevenue * 100"
              context="Monthly scope. Key efficiency metric. Lower is generally better."
            >
              <Card className="bg-muted/30 cursor-help">
                <CardContent className="p-3">
                  <div className="text-xs text-muted-foreground">Comm % of Revenue</div>
                  <div className="text-lg font-bold tabular-nums">{pct(comm.commPctGross)}</div>
                </CardContent>
              </Card>
            </FormulaTooltip>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
