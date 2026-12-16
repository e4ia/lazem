// صور البطاقة التموينية والفواتير (بحث، تأكيد، إيصال)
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

// البطاقة التموينية
await page.goto(BASE + '/ration', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(1200)
await page.evaluate(() => window.scrollTo(0, 0))
await page.screenshot({ path: `${OUT}/47-ration.png` })
await page.evaluate(() => window.scrollTo(0, 640))
await page.waitForTimeout(400)
await page.screenshot({ path: `${OUT}/48-ration-history.png` })

// الفواتير
await page.goto(BASE + '/bills', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(1100)
await page.evaluate(() => window.scrollTo(0, 0))
await page.screenshot({ path: `${OUT}/49-bills.png` })

// شيت الفاتورة
await page.locator('.bill-row').first().click()
await page.waitForTimeout(500)
await page.screenshot({ path: `${OUT}/50-bill-confirm.png` })

// الدفع → الإيصال
await page.getByRole('button', { name: /تأكيد الدفع/ }).click()
await page.waitForTimeout(1100)
await page.screenshot({ path: `${OUT}/51-receipt.png` })
console.log('✓ ration + bills')
await browser.close()
