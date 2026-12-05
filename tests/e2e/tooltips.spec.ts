import { test, expect, type Page } from '@playwright/test'

const views = [
  ['product', '1 Product'],
  ['packaging', '2 Packaging'],
  ['costs', '3 Costs'],
  ['b2c', '4 B2C Sales'],
  ['b2b', '5 B2B Sales'],
  ['po', '6 Orders'],
  ['commissions', '7 Commissions'],
  ['thirdparty', '8 Third Party'],
  ['overrides', '9 Overrides'],
  ['charts', '10 Charts'],
  ['dashboard', '11 Dashboard'],
  ['goalseek', '12 Goal Seek'],
  ['batch', '13 Batch'],
  ['subscriptions', '14 Subscriptions'],
  ['cashflow', '15 Cash Flow'],
  ['campaigns', '16 Campaigns'],
  ['scenarios', '17 Scenarios'],
  ['compare', '18 Compare'],
  ['auditlog', '19 Audit Log'],
  ['marketing', '20 Marketing'],
  ['shipping', '21 Shipping'],
  ['simulate', '● Simulate'],
] as const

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

for (const [value, tabName] of views) {
  test(`${tabName} exposes readable field help`, async ({ page }) => {
    await openCalculator(page)
    await openView(page, value, tabName)
    const help = page.getByRole('button', { name: /^Explain / }).first()
    await expect(help).toBeVisible()
    await help.focus()
    const tooltip = page.getByRole('tooltip').last()
    await expect(tooltip).toBeVisible()
    expect((await tooltip.textContent())?.trim().length).toBeGreaterThan(20)
    await page.keyboard.press('Escape')
    await expect(tooltip).toBeHidden()
  })
}

test('input help explains its formula and business purpose', async ({ page }) => {
  await openCalculator(page)
  const help = page.getByRole('button', { name: /^Explain .*Retail Price/i }).first()
  await expect(help).toBeVisible()
  await help.focus()
  const tooltip = page.getByRole('tooltip').last()
  await expect(tooltip).toContainText('Formula')
  await expect(tooltip).toContainText(/revenue|profit/i)
  await expect(tooltip).toContainText(/pack/i)
})

test('calculated output help exposes its formula and scope', async ({ page }) => {
  await openCalculator(page)
  await openView(page, 'dashboard', '11 Dashboard')
  const help = page.getByRole('button', { name: /^Explain COGS \/ Pack/i }).first()
  await expect(help).toBeVisible()
  await help.focus()
  const tooltip = page.getByRole('tooltip').last()
  await expect(tooltip).toContainText('Formula')
  await expect(tooltip).toContainText(/ingredient/i)
  await expect(tooltip).toContainText(/packaging/i)
  await expect(tooltip).toContainText(/pack/i)
})

test('blended revenue label and formula match the actual value', async ({ page }) => {
  await openCalculator(page)
  await openView(page, 'dashboard', '11 Dashboard')
  const help = page.getByRole('button', { name: 'Explain Blended Revenue / Pack', exact: true }).first()
  await expect(help).toBeVisible()
  await help.focus()
  const tooltip = page.getByRole('tooltip').last()
  await expect(tooltip).toContainText('totalRevenue / includedPacks')
  await expect(tooltip).not.toContainText('FixedCosts')
})

test('B2B computed outputs include exact formula help', async ({ page }) => {
  await openCalculator(page)
  await openView(page, 'b2b', '5 B2B Sales')
  const help = page.getByRole('button', { name: 'Explain Wholesale Price', exact: true }).first()
  await expect(help).toBeVisible()
  await help.focus()
  await expect(page.getByRole('tooltip').last()).toContainText('Retail Price × (1 − Wholesale Discount / 100)')
})

test.describe('touch and mobile tooltip behavior', () => {
  test.use({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true })

  test('touch opens field help within the phone viewport', async ({ page }) => {
    await openCalculator(page)
    const help = page.getByRole('button', { name: /^Explain .*Retail Price/i }).first()
    await expect(help).toBeVisible()
    await help.tap()
    const tooltip = page.getByRole('tooltip').last()
    await expect(tooltip).toBeVisible()
    const box = await tooltip.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.x).toBeGreaterThanOrEqual(0)
    expect(box!.x + box!.width).toBeLessThanOrEqual(375)
    expect(box!.y).toBeGreaterThanOrEqual(0)
  })
})
