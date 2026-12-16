// صور مسار البلاغ: التصنيفات الفرعية ودرجة الخطر، وخطوة الموقع الجديدة
import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
const OUT = '/downloads/lazem/screenshots'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ar-EG' })
const page = await ctx.newPage()

await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(600)
await page.getByRole('button', { name: 'مواطن', exact: true }).click()
await page.waitForURL('**/home', { timeout: 10000 })

await page.goto(BASE + '/report', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(900)
await page.locator('.pick', { hasText: 'التنمية المحلية' }).first().click()
await page.getByRole('button', { name: 'التالي' }).click()
await page.waitForTimeout(600)
await page.locator('.subcat', { hasText: 'إشغال طريق' }).first().click()
await page.locator('.sev', { hasText: 'متوسط' }).first().click()
await page.waitForTimeout(300)
await page.screenshot({ path: `${OUT}/34-subcats.png` })

await page.getByRole('button', { name: 'التالي' }).click()
await page.waitForTimeout(400)
await page.getByRole('button', { name: 'أكمل من غير صورة' }).click()
await page.waitForTimeout(2600) // نستنى الموقع والخريطة
await page.evaluate(() => window.scrollTo(0, 0))
await page.screenshot({ path: `${OUT}/35-location.png` })
console.log('✓ subcats + location')
await browser.close()
