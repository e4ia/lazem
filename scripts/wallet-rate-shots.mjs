// صور: شاشة النقاط بالسعر الجديد (30 نقطة = 1 جنيه) + شيت الاستبدال
import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
const OUT = '/downloads/lazem/screenshots'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ar-EG' })
const page = await ctx.newPage()
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })

await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(600)
await page.getByRole('button', { name: 'مواطن', exact: true }).click()
await page.waitForURL('**/home', { timeout: 10000 })

await page.goto(BASE + '/wallet', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(1300)
await page.evaluate(() => window.scrollTo(0, 0))
await page.screenshot({ path: `${OUT}/72-wallet-new-rate.png` })

// قسيمة الاستبدال: اختار كاش
await page.getByText('كاش على المحفظة').first().click()
await page.waitForTimeout(700)
await page.screenshot({ path: `${OUT}/73-wallet-redeem-sheet.png` })
await page.keyboard.press('Escape').catch(() => {})
await page.waitForTimeout(300)

// نفس الشاشة بعد التأكيد (لو مطلوب) — نقفل الشيت ونروح للتموين
await page.goto(BASE + '/wallet', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(900)
await page.evaluate(() => window.scrollTo(0, 620))
await page.waitForTimeout(400)
await page.screenshot({ path: `${OUT}/74-wallet-redeem-grid.png` })

console.log('console errors:', errors.length ? errors : 'none')
await browser.close()
