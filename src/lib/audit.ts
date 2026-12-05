import type { CalculatorState, AuditLogEntry, CommissionState } from "@/types/calculator";

let logIdCounter = 0;
const newLogId = () => `al_${++logIdCounter}_${Date.now()}`;

const money = (v: number) => `$${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
const pctStr = (v: number) => `${v.toFixed(1)}%`;

interface DiffResult {
  category: AuditLogEntry["category"];
  field: string;
  path: string;
  oldValue: string;
  newValue: string;
}

function pushDiff(diffs: DiffResult[], category: AuditLogEntry["category"], field: string, path: string, oldVal: unknown, newVal: unknown) {
  const moneyFields = ["Price", "Cost", "Revenue", "Balance", "Service", "Salary", "Bonus", "Expense", "Material", "shippingPerPack", "perItemBonus", "hourlyRate", "amount"];
  const pctFields = ["Rate", "Disc", "Percent", "Mix", "margin", " uplift", "Churn", "Growth"];
  const isMoney = typeof oldVal === "number" && moneyFields.some((f) => field.includes(f) || path.toLowerCase().includes(f.toLowerCase()));
  const isPct = typeof oldVal === "number" && pctFields.some((f) => field.includes(f) || path.toLowerCase().includes(f.toLowerCase()));
  const oldStr = typeof oldVal === "number" ? (isMoney ? money(oldVal) : isPct ? pctStr(oldVal) : String(oldVal)) : String(oldVal ?? "—");
  const newStr = typeof newVal === "number" ? (isMoney ? money(newVal) : isPct ? pctStr(newVal) : String(newVal)) : String(newVal ?? "—");
  if (oldStr === newStr) return;
  diffs.push({ category, field, path, oldValue: oldStr, newValue: newStr });
}

/**
 * Compare two CalculatorState objects and return a list of audit log entries
 * for every meaningful change. Uses stable entity IDs for array matching
 * where available; falls back to index matching for ID-less arrays.
 */
export function diffState(oldState: CalculatorState, newState: CalculatorState): AuditLogEntry[] {
  const diffs: DiffResult[] = [];
  const now = Date.now();

  // —— PRODUCT (SKUs) —— matched by id ——
  newState.skus.forEach((sku) => {
    const oldSku = oldState.skus.find((s) => s.id === sku.id);
    if (!oldSku) return; // new SKU added — handled by addSKU logging
    const p = `skus.${sku.id}`;
    if (sku.name !== oldSku.name) pushDiff(diffs, "Product", `${sku.name} — Name`, `${p}.name`, oldSku.name, sku.name);
    if (sku.unitsPerPack !== oldSku.unitsPerPack) pushDiff(diffs, "Product", `${sku.name} — Units/Pack`, `${p}.unitsPerPack`, oldSku.unitsPerPack, sku.unitsPerPack);
    if (sku.retailPrice !== oldSku.retailPrice) pushDiff(diffs, "Product", `${sku.name} — Retail Price`, `${p}.retailPrice`, oldSku.retailPrice, sku.retailPrice);
    if (sku.mixR !== oldSku.mixR) pushDiff(diffs, "Product", `${sku.name} — Retail Mix`, `${p}.mixR`, oldSku.mixR, sku.mixR);
    if (sku.mixW !== oldSku.mixW) pushDiff(diffs, "Product", `${sku.name} — Wholesale Mix`, `${p}.mixW`, oldSku.mixW, sku.mixW);
    if (sku.mixD !== oldSku.mixD) pushDiff(diffs, "Product", `${sku.name} — Distributor Mix`, `${p}.mixD`, oldSku.mixD, sku.mixD);
    // Packaging layers matched by id
    sku.packaging.forEach((layer) => {
      const oldLayer = oldSku.packaging.find((l) => l.id === layer.id);
      if (!oldLayer) return;
      const lp = `${p}.packaging.${layer.id}`;
      if (layer.name !== oldLayer.name) pushDiff(diffs, "Packaging", `${sku.name} — ${layer.name} — Name`, `${lp}.name`, oldLayer.name, layer.name);
      if (layer.costPerUnit !== oldLayer.costPerUnit) pushDiff(diffs, "Packaging", `${sku.name} — ${layer.name} — Cost/Unit`, `${lp}.costPerUnit`, oldLayer.costPerUnit, layer.costPerUnit);
      if (layer.unitsPerLayer !== oldLayer.unitsPerLayer) pushDiff(diffs, "Packaging", `${sku.name} — ${layer.name} — Units/Layer`, `${lp}.unitsPerLayer`, oldLayer.unitsPerLayer, layer.unitsPerLayer);
      if (layer.weightPerUnit !== oldLayer.weightPerUnit) pushDiff(diffs, "Packaging", `${sku.name} — ${layer.name} — Weight/Unit`, `${lp}.weightPerUnit`, oldLayer.weightPerUnit, layer.weightPerUnit);
      if (layer.included !== oldLayer.included) pushDiff(diffs, "Packaging", `${sku.name} — ${layer.name} — Included`, `${lp}.included`, oldLayer.included, layer.included);
    });
  });

  // —— INGREDIENTS —— matched by id ——
  newState.ingredients.forEach((ing) => {
    const oldIng = oldState.ingredients.find((i) => i.id === ing.id);
    if (!oldIng) return;
    const p = `ingredients.${ing.id}`;
    if (ing.name !== oldIng.name) pushDiff(diffs, "Ingredients", `${ing.name} — Name`, `${p}.name`, oldIng.name, ing.name);
    if (ing.mgPerUnit !== oldIng.mgPerUnit) pushDiff(diffs, "Ingredients", `${ing.name} — mg/Unit`, `${p}.mgPerUnit`, oldIng.mgPerUnit, ing.mgPerUnit);
    if (ing.costPerMg !== oldIng.costPerMg) pushDiff(diffs, "Ingredients", `${ing.name} — Cost/mg`, `${p}.costPerMg`, oldIng.costPerMg, ing.costPerMg);
    if (ing.supplierPaymentDays !== oldIng.supplierPaymentDays) pushDiff(diffs, "Ingredients", `${ing.name} — Payment Days`, `${p}.supplierPaymentDays`, oldIng.supplierPaymentDays, ing.supplierPaymentDays);
    if (JSON.stringify(ing.moqTiers) !== JSON.stringify(oldIng.moqTiers)) {
      pushDiff(diffs, "Ingredients", `${ing.name} — MOQ Tiers`, `${p}.moqTiers`, JSON.stringify(oldIng.moqTiers), JSON.stringify(ing.moqTiers));
    }
  });

  // —— CHANNELS ——
  if (newState.wDisc !== oldState.wDisc) pushDiff(diffs, "Channels", "Wholesale Discount", "wDisc", oldState.wDisc, newState.wDisc);
  if (newState.dDisc !== oldState.dDisc) pushDiff(diffs, "Channels", "Distributor Discount", "dDisc", oldState.dDisc, newState.dDisc);
  if (newState.includeR !== oldState.includeR) pushDiff(diffs, "Channels", "Include Retail", "includeR", oldState.includeR, newState.includeR);
  if (newState.includeW !== oldState.includeW) pushDiff(diffs, "Channels", "Include Wholesale", "includeW", oldState.includeW, newState.includeW);
  if (newState.includeD !== oldState.includeD) pushDiff(diffs, "Channels", "Include Distributor", "includeD", oldState.includeD, newState.includeD);

  // —— SHIPPING ——
  if (newState.shippingPerPack !== oldState.shippingPerPack) pushDiff(diffs, "Shipping", "Shipping/Pack (Retail)", "shippingPerPack", oldState.shippingPerPack, newState.shippingPerPack);
  if (newState.shippingPerPackW !== oldState.shippingPerPackW) pushDiff(diffs, "Shipping", "Shipping/Pack (Wholesale)", "shippingPerPackW", oldState.shippingPerPackW, newState.shippingPerPackW);
  if (newState.shippingPerPackD !== oldState.shippingPerPackD) pushDiff(diffs, "Shipping", "Shipping/Pack (Distributor)", "shippingPerPackD", oldState.shippingPerPackD, newState.shippingPerPackD);
  if (newState.useShippingRateTable !== oldState.useShippingRateTable) pushDiff(diffs, "Shipping", "Use Rate Table", "useShippingRateTable", oldState.useShippingRateTable, newState.useShippingRateTable);
  if (newState.includeShip !== oldState.includeShip) pushDiff(diffs, "Shipping", "Include Shipping", "includeShip", oldState.includeShip, newState.includeShip);
  if (newState.shippingEmployeesEnabled !== oldState.shippingEmployeesEnabled) pushDiff(diffs, "Shipping", "Shipping Employees Enabled", "shippingEmployeesEnabled", oldState.shippingEmployeesEnabled, newState.shippingEmployeesEnabled);

  // —— SHIPPING RATE BRACKETS —— (no IDs, index-matched)
  newState.shippingRateBrackets.forEach((br, i) => {
    const oldBr = oldState.shippingRateBrackets[i];
    if (!oldBr) return;
    if (br.maxWeightGrams !== oldBr.maxWeightGrams) pushDiff(diffs, "Shipping", `Rate Bracket ${i + 1} — Max Weight`, `shippingRateBrackets.${i}.maxWeightGrams`, oldBr.maxWeightGrams, br.maxWeightGrams);
    if (br.cost !== oldBr.cost) pushDiff(diffs, "Shipping", `Rate Bracket ${i + 1} — Cost`, `shippingRateBrackets.${i}.cost`, oldBr.cost, br.cost);
  });

  // —— SHIPPING EMPLOYEES —— matched by id ——
  newState.shippingEmployees.forEach((emp) => {
    const oldEmp = oldState.shippingEmployees.find((e) => e.id === emp.id);
    if (!oldEmp) return;
    const p = `shippingEmployees.${emp.id}`;
    if (emp.name !== oldEmp.name) pushDiff(diffs, "Shipping", `${emp.name} — Name`, `${p}.name`, oldEmp.name, emp.name);
    if (emp.title !== oldEmp.title) pushDiff(diffs, "Shipping", `${emp.name} — Title`, `${p}.title`, oldEmp.title, emp.title);
    if (emp.isHourly !== oldEmp.isHourly) pushDiff(diffs, "Shipping", `${emp.name} — Hourly`, `${p}.isHourly`, oldEmp.isHourly, emp.isHourly);
    if (emp.salary !== oldEmp.salary) pushDiff(diffs, "Shipping", `${emp.name} — Salary`, `${p}.salary`, oldEmp.salary, emp.salary);
    if (emp.hourlyRate !== oldEmp.hourlyRate) pushDiff(diffs, "Shipping", `${emp.name} — Hourly Rate`, `${p}.hourlyRate`, oldEmp.hourlyRate, emp.hourlyRate);
    if (emp.hoursPerWeek !== oldEmp.hoursPerWeek) pushDiff(diffs, "Shipping", `${emp.name} — Hours/Week`, `${p}.hoursPerWeek`, oldEmp.hoursPerWeek, emp.hoursPerWeek);
    if (emp.perItemBonus !== oldEmp.perItemBonus) pushDiff(diffs, "Shipping", `${emp.name} — Per-Item Bonus`, `${p}.perItemBonus`, oldEmp.perItemBonus, emp.perItemBonus);
    if (emp.perItemBonusEnabled !== oldEmp.perItemBonusEnabled) pushDiff(diffs, "Shipping", `${emp.name} — Bonus Enabled`, `${p}.perItemBonusEnabled`, oldEmp.perItemBonusEnabled, emp.perItemBonusEnabled);
  });

  // —— SHIPPING MATERIALS —— matched by id ——
  newState.shippingMaterials.forEach((mat) => {
    const oldMat = oldState.shippingMaterials.find((m) => m.id === mat.id);
    if (!oldMat) return;
    const p = `shippingMaterials.${mat.id}`;
    if (mat.name !== oldMat.name) pushDiff(diffs, "Shipping", `${mat.name} — Name`, `${p}.name`, oldMat.name, mat.name);
    if (mat.costPerPack !== oldMat.costPerPack) pushDiff(diffs, "Shipping", `${mat.name} — Cost/Pack`, `${p}.costPerPack`, oldMat.costPerPack, mat.costPerPack);
  });

  // —— OVERHEAD —— matched by id ——
  newState.overhead.forEach((oh) => {
    const oldOh = oldState.overhead.find((o) => o.id === oh.id);
    if (!oldOh) return;
    const p = `overhead.${oh.id}`;
    if (oh.name !== oldOh.name) pushDiff(diffs, "Overhead", `${oh.name} — Name`, `${p}.name`, oldOh.name, oh.name);
    if (oh.cost !== oldOh.cost) pushDiff(diffs, "Overhead", `${oh.name} — Cost`, `${p}.cost`, oldOh.cost, oh.cost);
  });

  // —— TAX ——
  if (newState.retailSalesTaxRate !== oldState.retailSalesTaxRate) pushDiff(diffs, "Tax", "Retail Sales Tax Rate", "retailSalesTaxRate", oldState.retailSalesTaxRate, newState.retailSalesTaxRate);
  if (newState.distributorImportDutyRate !== oldState.distributorImportDutyRate) pushDiff(diffs, "Tax", "Import Duty Rate", "distributorImportDutyRate", oldState.distributorImportDutyRate, newState.distributorImportDutyRate);

  // —— VOLUME —— matched by skuId ——
  newState.order.forEach((orderItem) => {
    const oldOrderItem = oldState.order.find((o) => o.skuId === orderItem.skuId);
    if (!oldOrderItem) return;
    if (orderItem.qty !== oldOrderItem.qty) {
      const sku = newState.skus.find((s) => s.id === orderItem.skuId);
      pushDiff(diffs, "Volume", `${sku?.name || orderItem.skuId} — Order Qty`, `order.${orderItem.skuId}.qty`, oldOrderItem.qty, orderItem.qty);
    }
  });

  newState.monthlyVolumes.forEach((mv) => {
    const oldMv = oldState.monthlyVolumes.find((m) => m.skuId === mv.skuId);
    if (!oldMv) return;
    if (mv.qty !== oldMv.qty) {
      const sku = newState.skus.find((s) => s.id === mv.skuId);
      pushDiff(diffs, "Volume", `${sku?.name || mv.skuId} — Monthly Qty`, `monthlyVolumes.${mv.skuId}.qty`, oldMv.qty, mv.qty);
    }
  });

  // —— CASH FLOW ——
  if (newState.startingCashBalance !== oldState.startingCashBalance) pushDiff(diffs, "Cash Flow", "Starting Cash Balance", "startingCashBalance", oldState.startingCashBalance, newState.startingCashBalance);
  if (newState.customerPaymentTerms.retailDays !== oldState.customerPaymentTerms.retailDays) pushDiff(diffs, "Cash Flow", "Retail Payment Terms (days)", "customerPaymentTerms.retailDays", oldState.customerPaymentTerms.retailDays, newState.customerPaymentTerms.retailDays);
  if (newState.customerPaymentTerms.wholesaleDays !== oldState.customerPaymentTerms.wholesaleDays) pushDiff(diffs, "Cash Flow", "Wholesale Payment Terms (days)", "customerPaymentTerms.wholesaleDays", oldState.customerPaymentTerms.wholesaleDays, newState.customerPaymentTerms.wholesaleDays);
  if (newState.customerPaymentTerms.distributorDays !== oldState.customerPaymentTerms.distributorDays) pushDiff(diffs, "Cash Flow", "Distributor Payment Terms (days)", "customerPaymentTerms.distributorDays", oldState.customerPaymentTerms.distributorDays, newState.customerPaymentTerms.distributorDays);
  if (newState.inventoryLeadTimeDays !== oldState.inventoryLeadTimeDays) pushDiff(diffs, "Cash Flow", "Inventory Lead Time", "inventoryLeadTimeDays", oldState.inventoryLeadTimeDays, newState.inventoryLeadTimeDays);
  if (newState.debtServiceMonthly !== oldState.debtServiceMonthly) pushDiff(diffs, "Cash Flow", "Debt Service", "debtServiceMonthly", oldState.debtServiceMonthly, newState.debtServiceMonthly);

  // —— SUBSCRIPTIONS —— matched by id ——
  newState.subscriptionPlans.forEach((plan) => {
    const oldPlan = oldState.subscriptionPlans.find((p) => p.id === plan.id);
    if (!oldPlan) return;
    const p = `subscriptionPlans.${plan.id}`;
    if (plan.name !== oldPlan.name) pushDiff(diffs, "Subscriptions", `${plan.name} — Name`, `${p}.name`, oldPlan.name, plan.name);
    if (plan.monthlyPrice !== oldPlan.monthlyPrice) pushDiff(diffs, "Subscriptions", `${plan.name} — Monthly Price`, `${p}.monthlyPrice`, oldPlan.monthlyPrice, plan.monthlyPrice);
    if (plan.startingSubscribers !== oldPlan.startingSubscribers) pushDiff(diffs, "Subscriptions", `${plan.name} — Starting Subscribers`, `${p}.startingSubscribers`, oldPlan.startingSubscribers, plan.startingSubscribers);
    if (plan.monthlyGrowthRate !== oldPlan.monthlyGrowthRate) pushDiff(diffs, "Subscriptions", `${plan.name} — Growth Rate`, `${p}.monthlyGrowthRate`, oldPlan.monthlyGrowthRate, plan.monthlyGrowthRate);
    if (plan.monthlyChurnRate !== oldPlan.monthlyChurnRate) pushDiff(diffs, "Subscriptions", `${plan.name} — Churn Rate`, `${p}.monthlyChurnRate`, oldPlan.monthlyChurnRate, plan.monthlyChurnRate);
    if (plan.cac !== oldPlan.cac) pushDiff(diffs, "Subscriptions", `${plan.name} — CAC`, `${p}.cac`, oldPlan.cac, plan.cac);
    if (plan.included !== oldPlan.included) pushDiff(diffs, "Subscriptions", `${plan.name} — Included`, `${p}.included`, oldPlan.included, plan.included);
    plan.items.forEach((item) => {
      const oldItem = oldPlan.items.find((i) => i.skuId === item.skuId);
      if (!oldItem) return;
      if (item.packsPerMonth !== oldItem.packsPerMonth) {
        pushDiff(diffs, "Subscriptions", `${plan.name} — ${item.skuName} — Packs/Month`, `${p}.items.${item.skuId}.packsPerMonth`, oldItem.packsPerMonth, item.packsPerMonth);
      }
    });
  });

  // —— THIRD-PARTY SERVICES —— matched by company and item names ——
  newState.thirdPartyCompanies.forEach((company) => {
    const oldCompany = oldState.thirdPartyCompanies.find((c) => c.name === company.name);
    if (!oldCompany) return;
    const p = `thirdPartyCompanies.${company.name}`;
    if (company.included !== oldCompany.included) pushDiff(diffs, "Overhead", `${company.name} — Included`, `${p}.included`, oldCompany.included, company.included);
    company.items.forEach((item) => {
      const oldItem = oldCompany.items.find((i) => i.name === item.name);
      if (!oldItem) return;
      if (item.cost !== oldItem.cost) pushDiff(diffs, "Overhead", `${company.name} — ${item.name} — Cost`, `${p}.items.${item.name}.cost`, oldItem.cost, item.cost);
    });
  });

  // —— COMMISSIONS ——
  const { president: newPres } = newState.commissions;
  const { president: oldPres } = oldState.commissions;
  if (newPres.name !== oldPres.name) pushDiff(diffs, "Commissions", `${newPres.name} — President Name`, "commissions.president.name", oldPres.name, newPres.name);
  if (newPres.val !== oldPres.val) pushDiff(diffs, "Commissions", `${newPres.name} — President Rate`, "commissions.president.val", oldPres.val, newPres.val);
  if (newPres.baseSalary !== oldPres.baseSalary) pushDiff(diffs, "Commissions", `${newPres.name} — President Base Salary`, "commissions.president.baseSalary", oldPres.baseSalary, newPres.baseSalary);

  type CommissionRole = CommissionState["vps"][0] | CommissionState["rsms"][0] | CommissionState["sps"][0];
  const diffRole = (oldRole: CommissionRole, newRole: CommissionRole, path: string) => {
    if (newRole.name !== oldRole.name) pushDiff(diffs, "Commissions", `${newRole.name} — Name`, `${path}.name`, oldRole.name, newRole.name);
    if (newRole.type !== oldRole.type) pushDiff(diffs, "Commissions", `${newRole.name} — Type`, `${path}.type`, oldRole.type, newRole.type);
    if (newRole.val !== oldRole.val) pushDiff(diffs, "Commissions", `${newRole.name} — Rate`, `${path}.val`, oldRole.val, newRole.val);
    if (newRole.baseSalary !== oldRole.baseSalary) pushDiff(diffs, "Commissions", `${newRole.name} — Base Salary`, `${path}.baseSalary`, oldRole.baseSalary, newRole.baseSalary);
    if (newRole.chR !== oldRole.chR) pushDiff(diffs, "Commissions", `${newRole.name} — Retail Enabled`, `${path}.chR`, oldRole.chR, newRole.chR);
    if (newRole.chW !== oldRole.chW) pushDiff(diffs, "Commissions", `${newRole.name} — Wholesale Enabled`, `${path}.chW`, oldRole.chW, newRole.chW);
    if (newRole.chD !== oldRole.chD) pushDiff(diffs, "Commissions", `${newRole.name} — Distributor Enabled`, `${path}.chD`, oldRole.chD, newRole.chD);
  };

  newState.commissions.vps.forEach((vp) => {
    const oldVp = oldState.commissions.vps.find((v) => v.id === vp.id);
    if (!oldVp) return;
    const p = `commissions.vps.${vp.id}`;
    diffRole(oldVp, vp, p);
    if (vp.includePres !== oldVp.includePres) pushDiff(diffs, "Commissions", `${vp.name} — Include President`, `${p}.includePres`, oldVp.includePres, vp.includePres);
  });

  newState.commissions.rsms.forEach((rsm) => {
    const oldRsm = oldState.commissions.rsms.find((r) => r.id === rsm.id);
    if (!oldRsm) return;
    const p = `commissions.rsms.${rsm.id}`;
    diffRole(oldRsm, rsm, p);
    if (rsm.assignedVP !== oldRsm.assignedVP) pushDiff(diffs, "Commissions", `${rsm.name} — Assigned VP`, `${p}.assignedVP`, oldRsm.assignedVP || "—", rsm.assignedVP || "—");
  });

  newState.commissions.sps.forEach((sp) => {
    const oldSp = oldState.commissions.sps.find((s) => s.id === sp.id);
    if (!oldSp) return;
    const p = `commissions.sps.${sp.id}`;
    diffRole(oldSp, sp, p);
    if (sp.assignedRSM !== oldSp.assignedRSM) pushDiff(diffs, "Commissions", `${sp.name} — Assigned RSM`, `${p}.assignedRSM`, oldSp.assignedRSM || "—", sp.assignedRSM || "—");
    if (sp.assignedVp_R !== oldSp.assignedVp_R) pushDiff(diffs, "Commissions", `${sp.name} — Retail VP`, `${p}.assignedVp_R`, oldSp.assignedVp_R || "—", sp.assignedVp_R || "—");
    if (sp.assignedVp_W !== oldSp.assignedVp_W) pushDiff(diffs, "Commissions", `${sp.name} — Wholesale VP`, `${p}.assignedVp_W`, oldSp.assignedVp_W || "—", sp.assignedVp_W || "—");
    if (sp.assignedVp_D !== oldSp.assignedVp_D) pushDiff(diffs, "Commissions", `${sp.name} — Distributor VP`, `${p}.assignedVp_D`, oldSp.assignedVp_D || "—", sp.assignedVp_D || "—");
    if (JSON.stringify(sp.bonuses) !== JSON.stringify(oldSp.bonuses)) {
      pushDiff(diffs, "Commissions", `${sp.name} — Bonuses`, `${p}.bonuses`, JSON.stringify(oldSp.bonuses), JSON.stringify(sp.bonuses));
    }
  });

  // —— OVERRIDES —— matched by id ——
  newState.overrides.forEach((ov) => {
    const oldOv = oldState.overrides.find((o) => o.id === ov.id);
    if (!oldOv) return;
    const p = `overrides.${ov.id}`;
    if (ov.name !== oldOv.name) pushDiff(diffs, "Overrides", `${ov.name} — Name`, `${p}.name`, oldOv.name, ov.name);
    if (ov.percentage !== oldOv.percentage) pushDiff(diffs, "Overrides", `${ov.name} — Percentage`, `${p}.percentage`, oldOv.percentage, ov.percentage);
    if (ov.basis !== oldOv.basis) pushDiff(diffs, "Overrides", `${ov.name} — Basis`, `${p}.basis`, oldOv.basis, ov.basis);
    if (ov.enabled !== oldOv.enabled) pushDiff(diffs, "Overrides", `${ov.name} — Enabled`, `${p}.enabled`, oldOv.enabled, ov.enabled);
    if (JSON.stringify(ov.channels) !== JSON.stringify(oldOv.channels)) {
      pushDiff(diffs, "Overrides", `${ov.name} — Channels`, `${p}.channels`, JSON.stringify(oldOv.channels), JSON.stringify(ov.channels));
    }
  });

  // —— AFFILIATES ——
  if (newState.affiliate.enabled !== oldState.affiliate.enabled) pushDiff(diffs, "Affiliates", "Affiliate Program Enabled", "affiliate.enabled", oldState.affiliate.enabled, newState.affiliate.enabled);
  if (newState.affiliate.monthlyNewReferrals !== oldState.affiliate.monthlyNewReferrals) pushDiff(diffs, "Affiliates", "Monthly New Referrals", "affiliate.monthlyNewReferrals", oldState.affiliate.monthlyNewReferrals, newState.affiliate.monthlyNewReferrals);
  if (newState.affiliate.clickToPurchaseRate !== oldState.affiliate.clickToPurchaseRate) pushDiff(diffs, "Affiliates", "Click-to-Purchase Rate", "affiliate.clickToPurchaseRate", oldState.affiliate.clickToPurchaseRate, newState.affiliate.clickToPurchaseRate);
  if (newState.affiliate.payoutDayOfMonth !== oldState.affiliate.payoutDayOfMonth) pushDiff(diffs, "Affiliates", "Payout Day", "affiliate.payoutDayOfMonth", oldState.affiliate.payoutDayOfMonth, newState.affiliate.payoutDayOfMonth);

  // —— CAMPAIGNS —— matched by id ——
  newState.campaigns.forEach((camp) => {
    const oldCamp = oldState.campaigns.find((c) => c.id === camp.id);
    if (!oldCamp) return;
    const p = `campaigns.${camp.id}`;
    if (camp.name !== oldCamp.name) pushDiff(diffs, "Campaigns", `${camp.name} — Name`, `${p}.name`, oldCamp.name, camp.name);
    if (camp.discountPercent !== oldCamp.discountPercent) pushDiff(diffs, "Campaigns", `${camp.name} — Discount %`, `${p}.discountPercent`, oldCamp.discountPercent, camp.discountPercent);
    if (camp.expectedVolumeUplift !== oldCamp.expectedVolumeUplift) pushDiff(diffs, "Campaigns", `${camp.name} — Volume Uplift`, `${p}.expectedVolumeUplift`, oldCamp.expectedVolumeUplift, camp.expectedVolumeUplift);
  });

  // —— MARKETING ——
  if (newState.marketingEnabled !== oldState.marketingEnabled) pushDiff(diffs, "System", "Marketing Enabled", "marketingEnabled", oldState.marketingEnabled, newState.marketingEnabled);

  // Marketing Employees matched by id
  newState.marketingEmployees.forEach((emp) => {
    const oldEmp = oldState.marketingEmployees.find((e) => e.id === emp.id);
    if (!oldEmp) return;
    const p = `marketingEmployees.${emp.id}`;
    if (emp.name !== oldEmp.name) pushDiff(diffs, "System", `${emp.name} — Name`, `${p}.name`, oldEmp.name, emp.name);
    if (emp.title !== oldEmp.title) pushDiff(diffs, "System", `${emp.name} — Title`, `${p}.title`, oldEmp.title, emp.title);
    if (emp.isHourly !== oldEmp.isHourly) pushDiff(diffs, "System", `${emp.name} — Hourly`, `${p}.isHourly`, oldEmp.isHourly, emp.isHourly);
    if (emp.salary !== oldEmp.salary) pushDiff(diffs, "System", `${emp.name} — Salary`, `${p}.salary`, oldEmp.salary, emp.salary);
    if (emp.hourlyRate !== oldEmp.hourlyRate) pushDiff(diffs, "System", `${emp.name} — Hourly Rate`, `${p}.hourlyRate`, oldEmp.hourlyRate, emp.hourlyRate);
    if (emp.hoursPerWeek !== oldEmp.hoursPerWeek) pushDiff(diffs, "System", `${emp.name} — Hours/Week`, `${p}.hoursPerWeek`, oldEmp.hoursPerWeek, emp.hoursPerWeek);
  });

  // Marketing Expenses matched by id
  newState.marketingExpenses.forEach((exp) => {
    const oldExp = oldState.marketingExpenses.find((e) => e.id === exp.id);
    if (!oldExp) return;
    const p = `marketingExpenses.${exp.id}`;
    if (exp.name !== oldExp.name) pushDiff(diffs, "System", `${exp.name} — Name`, `${p}.name`, oldExp.name, exp.name);
    if (exp.category !== oldExp.category) pushDiff(diffs, "System", `${exp.name} — Category`, `${p}.category`, oldExp.category, exp.category);
    if (exp.amount !== oldExp.amount) pushDiff(diffs, "System", `${exp.name} — Amount`, `${p}.amount`, oldExp.amount, exp.amount);
    if (JSON.stringify(exp.channels) !== JSON.stringify(oldExp.channels)) {
      pushDiff(diffs, "System", `${exp.name} — Channels`, `${p}.channels`, JSON.stringify(oldExp.channels), JSON.stringify(exp.channels));
    }
  });

  // Convert diffs to audit log entries
  return diffs.map((d) => ({
    id: newLogId(),
    timestamp: now,
    category: d.category,
    field: d.field,
    path: d.path,
    oldValue: d.oldValue,
    newValue: d.newValue,
  }));
}

/**
 * Create a manual audit log entry for CRUD operations (add/remove)
 */
export function createAuditEntry(
  category: AuditLogEntry["category"],
  field: string,
  path: string,
  oldValue: string,
  newValue: string
): AuditLogEntry {
  return {
    id: newLogId(),
    timestamp: Date.now(),
    category,
    field,
    path,
    oldValue,
    newValue,
  };
}

/**
 * Trim audit log to max entries, keeping the most recent
 */
export function trimAuditLog(log: AuditLogEntry[], maxEntries = 500): AuditLogEntry[] {
  if (log.length <= maxEntries) return log;
  return log.slice(-maxEntries);
}
