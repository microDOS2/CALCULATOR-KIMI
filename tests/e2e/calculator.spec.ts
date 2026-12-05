import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFile } from 'node:fs/promises'

async function openCalculator(page: Page) {
  await page.goto('/')
  const explore = page.getByRole('button', { name: /Explore on my own/ })
  if (await explore.isVisible().catch(() => false)) await explore.click()
  await expect(page.getByRole('main')).toBeVisible()
}

async function openView(page: Page, value: string, tabName: string) {
  const mobileSelect = page.getByLabel('Current view', { exact: true })
  if (await mobileSelect.isVisible().catch(() => false)) {
    await mobileSelect.selectOption(value)
  } else {
    const tab = page.getByRole('tab', { name: tabName, exact: true })
    if (await tab.getAttribute('aria-selected') !== 'true') await tab.click()
  }
}

test('starter product is viable and primary product fields have explicit labels', async ({ page }) => {
  await openCalculator(page)
  await expect(page.getByLabel(/Retail Price \/ Pack/)).toHaveValue('199.99')
  await expect(page.getByLabel('SKU Name', { exact: true })).toBeVisible()
  await expect(page.getByLabel(/Units \/ Pack/)).toHaveValue('10')
  await expect(page.getByLabel('% Retail', { exact: true })).toHaveValue('100')

  const labelViolations = await new AxeBuilder({ page }).withRules(['label']).analyze()
  expect(labelViolations.violations).toEqual([])
})

test('Goal Seek solves a decreasing ingredient-cost relationship', async ({ page }) => {
  await openCalculator(page)
  await page.getByLabel(/Retail Price \/ Pack/).fill('57.5')
  await openView(page, 'goalseek', '12 Goal Seek')
  await page.getByPlaceholder('e.g., 50').fill('-50')
  await page.getByRole('combobox').filter({ hasText: 'Retail Price' }).click()
  await page.getByRole('option', { name: 'Ingredient Cost (multiplier)' }).click()
  await page.getByRole('button', { name: 'Find Solution' }).click()

  const success = page.getByRole('status').filter({ hasText: 'Solution Found' })
  await expect(success).toBeVisible()
  await expect(success).toContainText('3.69x')
  await expect(success).toContainText('Achieved Total Gross Profit / Pack')
  await expect(success).toContainText('-$50')
  await expect(page.getByText('Target may be unreachable')).toHaveCount(0)
})

test('subscription activation adds product COGS to delayed cash outflow', async ({ page }) => {
  await openCalculator(page)
  await openView(page, 'subscriptions', '14 Subscriptions')
  await page.getByRole('checkbox', { name: /Include plan .* in projections/ }).check()
  await openView(page, 'cashflow', '15 Cash Flow')

  const march = page.getByRole('row').filter({ hasText: /^Mar/ })
  await expect(march).toBeVisible()
  const cogs = march.getByRole('cell').nth(7)
  await expect(cogs).not.toHaveText('$67,397.00')
  const value = Number((await cogs.textContent())?.replace(/[$,]/g, ''))
  expect(value).toBeGreaterThan(67_397)
  await expect(page.getByText('Cash Breakeven', { exact: true })).toBeVisible()
})

test('CSV export uses the scenario label and contains detailed model sections', async ({ page }) => {
  await openCalculator(page)
  await openView(page, 'subscriptions', '14 Subscriptions')
  await page.getByRole('checkbox', { name: /Include plan .* in projections/ }).check()
  await page.getByRole('textbox', { name: 'Scenario name' }).fill('Board Review')
  await page.getByRole('button', { name: 'Export model', exact: true }).click()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('menuitem', { name: 'CSV', exact: true }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename().toLowerCase()).toContain('board-review')
  const path = await download.path()
  const csv = await readFile(path!, 'utf8')
  expect(csv).toContain('Board Review')
  expect(csv).toContain('Purchase Order Line Items')
  expect(csv).toContain('Monthly Cash Flow')
  expect(csv).toContain('Subscription Plan: Basic Monthly')
})

test('simulator never exposes NaN or duplicated currency units', async ({ page }) => {
  await openCalculator(page)
  await openView(page, 'simulate', '● Simulate')
  await expect(page.getByText('Strategy Simulator', { exact: true })).toBeVisible()
  await expect(page.locator('body')).not.toContainText('NaN')
  const revenueDelta = page.locator('[data-calc-key="sim-revenue-per-pack"]').locator('xpath=following-sibling::div[1]')
  await expect(revenueDelta).toContainText('$0 (N/A)')
  await expect(revenueDelta).not.toContainText('$0$')
  await expect(page.locator('[data-calc-key="sim-break-even-packs"]')).toBeVisible()
})

test.describe('mobile', () => {
  test.use({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true })

  test('collapsed navigation and audit cards remain readable without page overflow', async ({ page }) => {
    await openCalculator(page)
    const select = page.getByLabel('Current view', { exact: true })
    await expect(select).toBeVisible()
    await expect(select).toHaveJSProperty('value', 'product')
    for (const tablist of await page.getByRole('tablist').all()) await expect(tablist).toBeHidden()

    await openView(page, 'dashboard', '11 Dashboard')
    await expect(select).toHaveJSProperty('value', 'dashboard')
    await expect(page.locator('[data-calc-key="dashboard-cogs-per-pack"]')).toBeVisible()
    await expect(page.getByText(/Assumptions Audit Trail/).first()).toBeVisible()

    const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    expect(hasOverflow).toBe(false)
    await expect(page.locator('body')).not.toContainText('+-$')
  })
})
