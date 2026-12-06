import { test, expect, type Page } from '@playwright/test'

test.use({ deviceScaleFactor: 2 })

async function openCalculator(page: Page) {
  await page.goto('/')
  const explore = page.getByRole('button', { name: /Explore on my own/ })
  if (await explore.isVisible().catch(() => false)) await explore.click()
  await expect(page.getByRole('main')).toBeVisible()
}

test('Audit Log category filter always lists all supported categories', async ({ page }) => {
  await openCalculator(page)
  await page.getByRole('tab', { name: '19 Audit Log', exact: true }).click()
  const trigger = page.getByRole('combobox')
  await expect(trigger).toBeVisible()
  await trigger.click()

  const options = page.getByRole('option')
  await expect(options.first()).toBeVisible()
  expect(await options.count()).toBeGreaterThanOrEqual(17)
  await expect(page.getByRole('option', { name: 'All Categories', exact: true })).toBeVisible()
  await expect(page.getByRole('option', { name: 'Product', exact: true })).toBeVisible()
  await expect(page.getByRole('option', { name: 'Shipping', exact: true })).toBeVisible()
  await expect(page.getByRole('option', { name: 'Commissions', exact: true })).toBeVisible()

  await page.getByRole('option', { name: 'Product', exact: true }).click()
  await expect(trigger).toContainText('Product')
})

for (const width of [1280, 1283, 1440, 1600]) {
  test(`desktop tools use exactly two non-wrapping rows at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await openCalculator(page)
    const title = page.getByRole('heading', { name: 'Channel Calculator', exact: true })
    const tutorial = page.getByRole('button', { name: 'Tutorial', exact: true })
    await expect(title).toBeVisible()
    await expect(tutorial).toBeVisible()
    const titleBox = await title.boundingBox()
    const tutorialBox = await tutorial.boundingBox()
    expect(titleBox!.x + titleBox!.width).toBeLessThan(tutorialBox!.x)
    const rows = page.getByRole('tablist')
    await expect(rows).toHaveCount(2)

    for (const row of await rows.all()) {
      await expect(row).toBeVisible()
      const distinctTopPositions = await row.evaluate((element) => {
        const tops = Array.from(element.querySelectorAll('button')).map((button) => Math.round(button.getBoundingClientRect().top))
        return new Set(tops).size
      })
      expect(distinctTopPositions).toBe(1)
      const firstItemIsReachable = await row.evaluate((element) => {
        const rowLeft = element.getBoundingClientRect().left
        const first = element.querySelector('button')
        return first ? first.getBoundingClientRect().left >= rowLeft - 1 : false
      })
      expect(firstItemIsReachable).toBe(true)
      const allItemsFit = await row.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)
      expect(allItemsFit).toBe(true)
      const everyLabelFitsOnOneLine = await row.evaluate((element) => Array.from(element.querySelectorAll('button')).every((button) => {
        const style = getComputedStyle(button)
        return style.whiteSpace === 'nowrap' && button.scrollWidth <= button.clientWidth + 1
      }))
      expect(everyLabelFitsOnOneLine).toBe(true)
    }

    const pageOverflows = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    expect(pageOverflows).toBe(false)
  })
}

test('intermediate widths use the compact selector instead of crowded tabs', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  await openCalculator(page)
  await expect(page.getByLabel('Current view', { exact: true })).toBeVisible()
  for (const tablist of await page.getByRole('tablist').all()) await expect(tablist).toBeHidden()
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false)
})
